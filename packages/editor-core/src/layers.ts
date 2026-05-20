import type { Layer, LayerEffect, Project } from "@pien-studio/types";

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
  return withUpdatedAt(project, project.layers.filter((l) => l.id !== layerId));
}

export function moveLayer(project: Project, layerId: string, delta: { dx: number; dy: number }): Project {
  return withUpdatedAt(
    project,
    project.layers.map((l) => (l.id === layerId ? { ...l, x: l.x + delta.dx, y: l.y + delta.dy } : l)),
  );
}

export function updateLayerTransform(project: Project, layerId: string, patch: TransformPatch): Project {
  return withUpdatedAt(
    project,
    project.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)),
  );
}

export function reorderLayer(project: Project, layerId: string, toIndex: number): Project {
  const fromIndex = project.layers.findIndex((l) => l.id === layerId);
  if (fromIndex < 0) return project;
  const layers = [...project.layers];
  const [picked] = layers.splice(fromIndex, 1);
  if (!picked) return project;
  layers.splice(Math.max(0, Math.min(toIndex, layers.length)), 0, picked);
  return withUpdatedAt(project, layers);
}

export function setLayerEffect(project: Project, layerId: string, effect: LayerEffect): Project {
  return withUpdatedAt(
    project,
    project.layers.map((l) => {
      if (l.id !== layerId) return l;
      const idx = l.effects.findIndex((e) => e.kind === effect.kind);
      const effects = idx >= 0 ? l.effects.map((e, i) => (i === idx ? effect : e)) : [...l.effects, effect];
      return { ...l, effects };
    }),
  );
}

export function removeLayerEffect(project: Project, layerId: string, kind: LayerEffect["kind"]): Project {
  return withUpdatedAt(
    project,
    project.layers.map((l) => (l.id === layerId ? { ...l, effects: l.effects.filter((e) => e.kind !== kind) } : l)),
  );
}

export function setLayerVisible(project: Project, layerId: string, visible: boolean): Project {
  return withUpdatedAt(
    project,
    project.layers.map((l) => (l.id === layerId ? { ...l, visible } : l)),
  );
}

export function setEffectEnabled(project: Project, layerId: string, kind: LayerEffect["kind"], enabled: boolean): Project {
  return withUpdatedAt(
    project,
    project.layers.map((l) =>
      l.id === layerId
        ? { ...l, effects: l.effects.map((e) => (e.kind === kind ? { ...e, enabled } : e)) }
        : l,
    ),
  );
}
