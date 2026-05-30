import { z } from "zod";

export const LayerTypeSchema = z.enum(["raster", "text", "sticker"]);

export const AssetRefSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("inline"), uri: z.string() }),
  z.object({ kind: z.literal("stored"), id: z.string() }),
  z.object({ kind: z.literal("remote"), uri: z.string() }),
]);

export const FaceBlurMethodSchema = z.enum(["gaussian", "pixelate", "censor"]);

export const FaceBlurRegionSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  sourceWidth: z.number().optional(),
  sourceHeight: z.number().optional(),
  censorColor: z.string().optional(),
});

export const FaceBlurEffectSchema = z.object({
  kind: z.literal("face-blur"),
  enabled: z.boolean().default(true),
  method: FaceBlurMethodSchema,
  amount: z.number().int().min(4).max(40),
  regions: z.array(FaceBlurRegionSchema),
  censorColor: z.string().optional(),
});

export const LayerEffectSchema = FaceBlurEffectSchema;

const BaseLayerSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  effects: z.array(LayerEffectSchema).default([]),
  visible: z.boolean().default(true),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  scale: z.number().default(1),
  rotation: z.number().default(0),
  opacity: z.number().min(0).max(1).default(1),
});

export const RasterLayerSchema = BaseLayerSchema.extend({
  type: z.literal("raster"),
  asset: AssetRefSchema.nullable(),
  runtimeSourceUri: z.string().optional(),
});

export const TextLayerSchema = BaseLayerSchema.extend({
  type: z.literal("text"),
  text: z.string(),
  fontFamily: z.string().default("system-ui"),
  fontSize: z.number().positive().default(48),
  color: z.string().default("#111827"),
});

export const StickerLayerSchema = BaseLayerSchema.extend({
  type: z.literal("sticker"),
  asset: AssetRefSchema.nullable(),
  runtimeSourceUri: z.string().optional(),
  stickerId: z.string().optional(),
});

export const LayerSchema = z.discriminatedUnion("type", [
  RasterLayerSchema,
  TextLayerSchema,
  StickerLayerSchema,
]);

export const AspectRatioSchema = z.enum([
  "1:1",
  "4:5",
  "9:16",
  "16:9",
  "4:3",
  "3:2",
  "free",
]);

export type AspectRatio = z.infer<typeof AspectRatioSchema>;

export const CanvasSizeSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  unit: z.enum(["px", "in", "cm"]).default("px"),
});

export const ProjectSchema = z.object({
  id: z.string(),
  title: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  canvas: CanvasSizeSchema,
  aspectRatio: AspectRatioSchema,
  layers: z.array(LayerSchema),
});

export const PresetAspectRatioSchema = z.object({
  label: z.string(),
  value: AspectRatioSchema,
  width: z.number(),
  height: z.number(),
});

export type PresetAspectRatio = z.infer<typeof PresetAspectRatioSchema>;

export const PRESET_CANVAS_SIZES: PresetAspectRatio[] = [
  { label: "Square (1:1)", value: "1:1", width: 1080, height: 1080 },
  { label: "Portrait (4:5)", value: "4:5", width: 1080, height: 1350 },
  { label: "Story (9:16)", value: "9:16", width: 1080, height: 1920 },
  { label: "Widescreen (16:9)", value: "16:9", width: 1920, height: 1080 },
  { label: "Photo (4:3)", value: "4:3", width: 1440, height: 1080 },
  { label: "Classic (3:2)", value: "3:2", width: 1620, height: 1080 },
];

export const ProjectFileV1Schema = z.object({
  format: z.literal("pien.project"),
  version: z.literal(2),
  exportedAt: z.string(),
  app: z.object({
    name: z.literal("pien.studio"),
    platform: z.enum(["web", "mobile", "desktop"]).default("web"),
  }),
  project: ProjectSchema,
  assets: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["image", "sticker", "font", "frame"]),
      name: z.string(),
      uri: z.string(),
      checksum: z.string().optional(),
    }),
  ),
  history: z.object({
    checkpointCount: z.number().int().nonnegative().default(0),
  }),
});

export const ProjectFileSchema = ProjectFileV1Schema;

export type Project = z.infer<typeof ProjectSchema>;
export type Layer = z.infer<typeof LayerSchema>;
export type RasterLayer = z.infer<typeof RasterLayerSchema>;
export type TextLayer = z.infer<typeof TextLayerSchema>;
export type StickerLayer = z.infer<typeof StickerLayerSchema>;
export type LayerType = z.infer<typeof LayerTypeSchema>;
export type AssetRef = z.infer<typeof AssetRefSchema>;
export type LayerEffect = z.infer<typeof LayerEffectSchema>;
export type FaceBlurMethod = z.infer<typeof FaceBlurMethodSchema>;
export type FaceBlurRegion = z.infer<typeof FaceBlurRegionSchema>;
export type FaceBlurEffect = z.infer<typeof FaceBlurEffectSchema>;
export type ProjectFile = z.infer<typeof ProjectFileSchema>;

export function getAssetRefId(
  asset: AssetRef | null | undefined,
): string | undefined {
  return asset?.kind === "stored" ? asset.id : undefined;
}

export function getLayerAssetRef(layer: Layer): AssetRef | null | undefined {
  return layer.type === "raster" || layer.type === "sticker"
    ? layer.asset
    : undefined;
}

export function getLayerRuntimeSource(layer: Layer): string | undefined {
  if (layer.type !== "raster" && layer.type !== "sticker") return undefined;
  return (
    layer.runtimeSourceUri ??
    (layer.asset?.kind === "inline" || layer.asset?.kind === "remote"
      ? layer.asset.uri
      : undefined)
  );
}

export function normalizeLayerEffect(effect: LayerEffect): LayerEffect {
  if (effect.kind === "face-blur") {
    return {
      ...effect,
      enabled: effect.enabled ?? true,
      amount: Math.max(4, Math.min(40, Math.round(effect.amount))),
      regions: Array.isArray(effect.regions) ? effect.regions : [],
    };
  }
  return effect;
}

export function normalizeProject(project: Project): Project {
  return {
    ...project,
    canvas: {
      width: Math.max(1, Math.round(project.canvas.width)),
      height: Math.max(1, Math.round(project.canvas.height)),
      unit: project.canvas.unit,
    },
    layers: project.layers.map((layer) => ({
      ...layer,
      width: Math.max(1, Math.round(layer.width)),
      height: Math.max(1, Math.round(layer.height)),
      scale: Number.isFinite(layer.scale) ? layer.scale : 1,
      rotation: Number.isFinite(layer.rotation) ? layer.rotation : 0,
      opacity: Number.isFinite(layer.opacity)
        ? Math.max(0, Math.min(1, layer.opacity))
        : 1,
      effects: Array.isArray(layer.effects)
        ? layer.effects.map(normalizeLayerEffect)
        : [],
    })),
  };
}
