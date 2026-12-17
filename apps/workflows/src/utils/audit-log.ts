import { AuditLog, NoopTinybird, Tinybird } from "@openstatus/tinybird";

import { env } from "../env";

// Without Tinybird a refused write would stop the incident and its alerts.
const tb = env().TINYBIRD_NOOP
  ? new NoopTinybird()
  : new Tinybird({
      token: env().TINY_BIRD_API_KEY,
      baseUrl: env().TINYBIRD_URL,
    });

export const checkerAudit = new AuditLog({ tb });
