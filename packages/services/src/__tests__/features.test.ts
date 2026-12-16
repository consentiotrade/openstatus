import { afterEach, describe, expect, test } from "vitest";

import { ForbiddenError } from "../errors";
import { type Feature, isFeatureEnabled, requireFeature } from "../features";
import type { Workspace } from "../types";

const none = new Set<string>();
// A placeholder outside the registry, so the logic is tested apart from it.
const feature = "test-feature" as Feature;

describe("isFeatureEnabled", () => {
  test("workspace off the allowlist", () => {
    expect(isFeatureEnabled({ id: 987654321 }, feature, none)).toBe(false);
  });

  test("env override enables it for every workspace", () => {
    expect(
      isFeatureEnabled({ id: 987654321 }, feature, new Set([feature])),
    ).toBe(true);
  });
});

describe("hosted allowlist on a self-hosted instance", () => {
  const processEnv: Record<string, string | undefined> = process.env;
  const saved = processEnv.SELF_HOST;
  afterEach(() => {
    if (saved === undefined) delete processEnv.SELF_HOST;
    else processEnv.SELF_HOST = saved;
  });

  test("workspace 1 is on the allowlist of the hosted product", () => {
    delete processEnv.SELF_HOST;
    expect(isFeatureEnabled({ id: 1 }, "subscriber-outbox", none)).toBe(true);
  });

  test("workspace 1 of a self-hosted instance is not", () => {
    processEnv.SELF_HOST = "true";
    expect(isFeatureEnabled({ id: 1 }, "subscriber-outbox", none)).toBe(false);
    expect(
      isFeatureEnabled(
        { id: 1 },
        "subscriber-outbox",
        new Set(["subscriber-outbox"]),
      ),
    ).toBe(true);
  });
});

describe("requireFeature", () => {
  test("throws ForbiddenError when disabled", () => {
    const processEnv: Record<string, string | undefined> = process.env;
    const saved = processEnv.OPENSTATUS_FEATURES;
    delete processEnv.OPENSTATUS_FEATURES;
    try {
      const workspace = { id: 987654321 } as Workspace;
      expect(() =>
        requireFeature(
          { workspace, actor: { type: "system", job: "test" } },
          feature,
        ),
      ).toThrow(ForbiddenError);
    } finally {
      if (saved !== undefined) processEnv.OPENSTATUS_FEATURES = saved;
    }
  });
});
