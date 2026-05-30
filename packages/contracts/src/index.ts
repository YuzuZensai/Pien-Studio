import { z } from "zod";

export const LocaleSchema = z.enum(["en", "th", "ja"]);

export const DeviceSessionRequestSchema = z.object({
  deviceId: z.string().min(4),
  locale: LocaleSchema,
});

export const DeviceSessionResponseSchema = z.object({
  token: z.string(),
  scope: z.literal("local-sync"),
});

export const SyncBootstrapResponseSchema = z.object({
  replication: z.object({
    pull: z.string(),
    push: z.string(),
    strategy: z.literal("operation-log"),
  }),
});

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    details: z.unknown().optional(),
  }),
});

export type DeviceSessionRequest = z.infer<typeof DeviceSessionRequestSchema>;
export type DeviceSessionResponse = z.infer<typeof DeviceSessionResponseSchema>;
export type SyncBootstrapResponse = z.infer<typeof SyncBootstrapResponseSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
