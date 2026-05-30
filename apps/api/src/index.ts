import { Elysia } from "elysia";
import { DeviceSessionRequestSchema } from "@pien-studio/contracts";

function errorResponse(code: string, message: string, status = 400) {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function createApp() {
  return new Elysia()
    .get("/", () => ({
      name: "pien-api",
      status: "ok",
    }))
    .get("/health", () => ({ ok: true, service: "pien-api" }))
    .get("/v1/health", () => ({ ok: true, service: "pien-api" }))
    .post("/v1/auth/device", ({ body }) => {
      const parsed = DeviceSessionRequestSchema.safeParse(body);
      if (!parsed.success) {
        return errorResponse(
          "invalid_device_payload",
          "Device payload is invalid",
        );
      }
      return {
        token: `dev_${parsed.data.deviceId}`,
        scope: "local-sync",
      };
    })
    .get("/v1/sync/bootstrap", () => ({
      replication: {
        pull: "/v1/sync/pull",
        push: "/v1/sync/push",
        strategy: "operation-log",
      },
    }))
    .post("/v1/sync/pull", () =>
      errorResponse(
        "sync_not_implemented",
        "Sync pull is not implemented yet",
        501,
      ),
    )
    .post("/v1/sync/push", () =>
      errorResponse(
        "sync_not_implemented",
        "Sync push is not implemented yet",
        501,
      ),
    );
}

if (import.meta.main) {
  createApp().listen(4000);
  console.log("pien api listening on http://localhost:4000");
}
