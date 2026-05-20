import type { Project } from "@pien-studio/types";
import { normalizeEffect } from "./effects/registry";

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
      width: layer.width !== undefined ? Math.max(1, Math.round(layer.width)) : undefined,
      height: layer.height !== undefined ? Math.max(1, Math.round(layer.height)) : undefined,
      scale: Number.isFinite(layer.scale) ? layer.scale : 1,
      rotation: Number.isFinite(layer.rotation) ? layer.rotation : 0,
      opacity: Number.isFinite(layer.opacity) ? Math.max(0, Math.min(1, layer.opacity)) : 1,
      effects: Array.isArray(layer.effects) ? layer.effects.map(normalizeEffect) : [],
    })),
  };
}
