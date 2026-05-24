import type { Layer, LayerEffect, Project } from "@pien-studio/types";
import { normalizeEffect } from "./effects/registry";

export type LayerFactoryOptions = {
  id?: string;
  name?: string;
  sourceUri?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
};

export type TransformPatch = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scale?: number;
  rotation?: number;
  opacity?: number;
  sourceUri?: string;
  effects?: LayerEffect[];
};

function withUpdatedAt(project: Project, layers: Layer[]): Project {
  return { ...project, layers, updatedAt: new Date().toISOString() };
}

function updateLayer(project: Project, layerId: string, updater: (layer: Layer) => Layer): Project {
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
  return (Object.keys(patch) as (keyof TransformPatch)[]).some((key) => layer[key] !== patch[key]);
}

export function createLayer(type: Layer["type"], options: LayerFactoryOptions = {}): Layer {
  return {
    id: options.id ?? crypto.randomUUID(),
    type,
    name: options.name,
    sourceUri: options.sourceUri,
    effects: [],
    visible: true,
    x: options.x ?? 110,
    y: options.y ?? 90,
    width: options.width,
    height: options.height,
    scale: 1,
    rotation: 0,
    opacity: 1,
  };
}

export function addLayer(project: Project, layer: Layer): Project {
  return withUpdatedAt(project, [...project.layers, layer]);
}

export function removeLayer(project: Project, layerId: string): Project {
  if (!project.layers.some((l) => l.id === layerId)) return project;
  return withUpdatedAt(project, project.layers.filter((l) => l.id !== layerId));
}

export function moveLayer(project: Project, layerId: string, delta: { dx: number; dy: number }): Project {
  if (delta.dx === 0 && delta.dy === 0) return project;
  return updateLayer(project, layerId, (l) => ({ ...l, x: l.x + delta.dx, y: l.y + delta.dy }));
}

export function updateLayerTransform(project: Project, layerId: string, patch: TransformPatch): Project {
  return updateLayer(project, layerId, (l) => (hasTransformPatchChange(l, patch) ? { ...l, ...patch } : l));
}

export function reorderLayer(project: Project, layerId: string, toIndex: number): Project {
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

export function setLayerEffect(project: Project, layerId: string, effect: LayerEffect): Project {
  const normalizedEffect = normalizeEffect(effect);
  return updateLayer(project, layerId, (l) => {
    const idx = l.effects.findIndex((e) => e.kind === normalizedEffect.kind);
    const effects = idx >= 0 ? l.effects.map((e, i) => (i === idx ? normalizedEffect : e)) : [...l.effects, normalizedEffect];
    if (JSON.stringify(effects) === JSON.stringify(l.effects)) return l;
    return { ...l, effects };
  });
}

export function removeLayerEffect(project: Project, layerId: string, kind: LayerEffect["kind"]): Project {
  return updateLayer(project, layerId, (l) => {
    if (!l.effects.some((e) => e.kind === kind)) return l;
    return { ...l, effects: l.effects.filter((e) => e.kind !== kind) };
  });
}

export function setLayerVisible(project: Project, layerId: string, visible: boolean): Project {
  return updateLayer(project, layerId, (l) => (l.visible === visible ? l : { ...l, visible }));
}

export function setEffectEnabled(project: Project, layerId: string, kind: LayerEffect["kind"], enabled: boolean): Project {
  return updateLayer(project, layerId, (l) => {
    const effect = l.effects.find((e) => e.kind === kind);
    if (!effect || effect.enabled === enabled) return l;
    return { ...l, effects: l.effects.map((e) => (e.kind === kind ? { ...e, enabled } : e)) };
  });
}
