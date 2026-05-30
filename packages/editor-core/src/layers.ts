import type {
  AssetRef,
  Layer,
  LayerEffect,
  LayerType,
  Project,
  RasterLayer,
  StickerLayer,
  TextLayer,
} from "@pien-studio/types";
import { normalizeEffect } from "./effects/registry";

export type LayerFactoryOptions = {
  id?: string;
  name?: string;
  asset?: AssetRef | null;
  runtimeSourceUri?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  stickerId?: string;
};

export type TransformPatch = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scale?: number;
  rotation?: number;
  opacity?: number;
  asset?: AssetRef | null;
  runtimeSourceUri?: string;
  effects?: LayerEffect[];
};

function withUpdatedAt(project: Project, layers: Layer[]): Project {
  return { ...project, layers, updatedAt: new Date().toISOString() };
}

function updateLayer(
  project: Project,
  layerId: string,
  updater: (layer: Layer) => Layer,
): Project {
  let changed = false;
  const layers = project.layers.map((layer) => {
    if (layer.id !== layerId) return layer;
    const nextLayer = updater(layer);
    if (nextLayer !== layer) changed = true;
    return nextLayer;
  });

  return changed ? withUpdatedAt(project, layers) : project;
}

function hasTransformPatchChange(layer: Layer, patch: TransformPatch): boolean {
  return (Object.keys(patch) as (keyof TransformPatch)[]).some((key) => {
    if (
      (key === "asset" || key === "runtimeSourceUri") &&
      layer.type !== "raster" &&
      layer.type !== "sticker"
    )
      return false;
    return (layer as Layer & TransformPatch)[key] !== patch[key];
  });
}

export function createLayer(
  type: LayerType,
  options: LayerFactoryOptions = {},
): Layer {
  const base = {
    id: options.id ?? crypto.randomUUID(),
    name: options.name,
    effects: [],
    visible: true,
    x: options.x ?? 110,
    y: options.y ?? 90,
    width: options.width ?? 200,
    height: options.height ?? 150,
    scale: 1,
    rotation: 0,
    opacity: 1,
  };

  if (type === "text") {
    return {
      ...base,
      type,
      text: options.text ?? "Text",
      fontFamily: options.fontFamily ?? "system-ui",
      fontSize: options.fontSize ?? 48,
      color: options.color ?? "#111827",
    } satisfies TextLayer;
  }

  if (type === "sticker") {
    return {
      ...base,
      type,
      asset: options.asset ?? null,
      runtimeSourceUri: options.runtimeSourceUri,
      stickerId: options.stickerId,
    } satisfies StickerLayer;
  }

  return {
    ...base,
    type,
    asset: options.asset ?? null,
    runtimeSourceUri: options.runtimeSourceUri,
  } satisfies RasterLayer;
}

export function addLayer(project: Project, layer: Layer): Project {
  return withUpdatedAt(project, [...project.layers, layer]);
}

export function removeLayer(project: Project, layerId: string): Project {
  if (!project.layers.some((l) => l.id === layerId)) return project;
  return withUpdatedAt(
    project,
    project.layers.filter((l) => l.id !== layerId),
  );
}

export function moveLayer(
  project: Project,
  layerId: string,
  delta: { dx: number; dy: number },
): Project {
  if (delta.dx === 0 && delta.dy === 0) return project;
  return updateLayer(project, layerId, (l) => ({
    ...l,
    x: l.x + delta.dx,
    y: l.y + delta.dy,
  }));
}

export function updateLayerTransform(
  project: Project,
  layerId: string,
  patch: TransformPatch,
): Project {
  return updateLayer(project, layerId, (l) => {
    if (!hasTransformPatchChange(l, patch)) return l;
    if (l.type === "text") {
      const { asset, runtimeSourceUri, ...textPatch } = patch;
      void asset;
      void runtimeSourceUri;
      return { ...l, ...textPatch };
    }
    return { ...l, ...patch };
  });
}

export function reorderLayer(
  project: Project,
  layerId: string,
  toIndex: number,
): Project {
  const fromIndex = project.layers.findIndex((l) => l.id === layerId);
  if (fromIndex < 0) return project;
  const layers = [...project.layers];
  const [picked] = layers.splice(fromIndex, 1);
  if (!picked) return project;
  const nextIndex = Math.max(0, Math.min(toIndex, layers.length));
  if (fromIndex === nextIndex) return project;
  layers.splice(nextIndex, 0, picked);
  return withUpdatedAt(project, layers);
}

export function setLayerEffect(
  project: Project,
  layerId: string,
  effect: LayerEffect,
): Project {
  const normalizedEffect = normalizeEffect(effect);
  return updateLayer(project, layerId, (l) => {
    const idx = l.effects.findIndex((e) => e.kind === normalizedEffect.kind);
    const effects =
      idx >= 0
        ? l.effects.map((e, i) => (i === idx ? normalizedEffect : e))
        : [...l.effects, normalizedEffect];
    if (JSON.stringify(effects) === JSON.stringify(l.effects)) return l;
    return { ...l, effects };
  });
}

export function removeLayerEffect(
  project: Project,
  layerId: string,
  kind: LayerEffect["kind"],
): Project {
  return updateLayer(project, layerId, (l) => {
    if (!l.effects.some((e) => e.kind === kind)) return l;
    return { ...l, effects: l.effects.filter((e) => e.kind !== kind) };
  });
}

export function setLayerVisible(
  project: Project,
  layerId: string,
  visible: boolean,
): Project {
  return updateLayer(project, layerId, (l) =>
    l.visible === visible ? l : { ...l, visible },
  );
}

export function setEffectEnabled(
  project: Project,
  layerId: string,
  kind: LayerEffect["kind"],
  enabled: boolean,
): Project {
  return updateLayer(project, layerId, (l) => {
    const effect = l.effects.find((e) => e.kind === kind);
    if (!effect || effect.enabled === enabled) return l;
    return {
      ...l,
      effects: l.effects.map((e) => (e.kind === kind ? { ...e, enabled } : e)),
    };
  });
}
