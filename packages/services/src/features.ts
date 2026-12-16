import type { ServiceContext } from "./context";
import { ForbiddenError } from "./errors";
import type { Workspace } from "./types";

const featureWorkspaces = {
  // Status report and maintenance mutations enqueue subscriber notifications
  // on the outbox instead of dispatching inline. Removed with the inline path.
  "subscriber-outbox": [1, 3],
  // Monitor alerts are written to the generic `outbox` instead of
  // `notification_outbox`. Removed with the legacy store and drainer.
  "monitor-outbox": [1, 3],
} satisfies Record<string, ReadonlyArray<number>>;

export type Feature = keyof typeof featureWorkspaces;

export const FEATURES = Object.keys(featureWorkspaces) as Feature[];

// `OPENSTATUS_FEATURES` (comma list) turns a feature on for every workspace:
// local dev, self-hosting and test runs.
function featuresFromEnv(): Set<string> {
  const processEnv: Record<string, string | undefined> = process.env;
  const raw = processEnv.OPENSTATUS_FEATURES ?? "";
  return new Set(
    raw
      .split(",")
      .map((f) => f.trim())
      .filter(Boolean),
  );
}

export function isFeatureEnabled(
  workspace: Pick<Workspace, "id">,
  feature: Feature,
  envFeatures: Set<string> = featuresFromEnv(),
): boolean {
  // widened so an empty registry (`Feature` = never) still typechecks
  const allowlist: Record<string, ReadonlyArray<number>> = featureWorkspaces;
  // The ids are workspaces of openstatus.dev. A self-hosted instance numbers its own
  // from 1, and without `workflows` nothing would drain the outbox they opt in to.
  const isHostedWorkspace =
    process.env.SELF_HOST !== "true" &&
    (allowlist[feature]?.includes(workspace.id) ?? false);
  return isHostedWorkspace || envFeatures.has(feature);
}

export function enabledFeatures(workspace: Pick<Workspace, "id">): Feature[] {
  const envFeatures = featuresFromEnv();
  return FEATURES.filter((f) => isFeatureEnabled(workspace, f, envFeatures));
}

export function requireFeature(ctx: ServiceContext, feature: Feature): void {
  if (!isFeatureEnabled(ctx.workspace, feature)) {
    throw new ForbiddenError(`Feature not enabled: ${feature}`);
  }
}
