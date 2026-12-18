import type {
  Request as CfRequest,
  Response as CfResponse,
  ExecutionContext,
} from "@cloudflare/workers-types";
import type { RoomWorkerEnv } from "@sprintjam/types/env";
import * as Sentry from "@sentry/cloudflare";

import { getMcpOAuthProvider, withMcpOAuthCors } from "./controllers/mcp-oauth";
import { PlanningRoom } from "./durable-objects/planning-room";
import { checkOAuthRateLimit } from "./lib/rate-limit";

const SENTRY_DSN =
  "https://0b2449c78219ad9b18859ecd35770126@o4512330606247936.ingest.de.sentry.io/4512330615357520";

export default Sentry.withSentry<RoomWorkerEnv, unknown>(
  (env) => ({
    dsn: SENTRY_DSN,
    sampleRate: 1,
    enableLogs: false,
    tracesSampleRate: 0,
    beforeSend(event) {
      return event.exception?.values?.length ? event : null;
    },
    beforeSendTransaction() {
      return null;
    },
    environment: env.ENVIRONMENT,
    enabled: env.ENVIRONMENT !== "development",
  }),
  {
    async fetch(
      request: CfRequest,
      env: RoomWorkerEnv,
      context: ExecutionContext,
    ): Promise<CfResponse> {
      const url = new URL(request.url);
      if (url.pathname === "/mcp" && request.method === "OPTIONS") {
        return withMcpOAuthCors(new Response(null, { status: 204 }));
      }

      if (url.pathname === "/authorize" || url.pathname.startsWith("/oauth/")) {
        const rateLimitResponse = await checkOAuthRateLimit(request, env);
        if (rateLimitResponse) {
          return withMcpOAuthCors(rateLimitResponse);
        }
      }

      const response = await getMcpOAuthProvider(env).fetch(
        request,
        env,
        context,
      );
      return url.pathname === "/mcp" ? withMcpOAuthCors(response) : response;
    },
  },
);

export { PlanningRoom };
