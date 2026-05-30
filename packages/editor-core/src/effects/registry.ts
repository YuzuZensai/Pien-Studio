import type { LayerEffect } from "@pien-studio/types";
import { faceBlurDefinition } from "./face-blur";

export type EffectDefinition = {
  kind: LayerEffect["kind"];
  normalize: (effect: LayerEffect) => LayerEffect;
};

const definitions = [faceBlurDefinition] as EffectDefinition[];

const effectRegistry = new Map<string, EffectDefinition>(
  definitions.map((def) => [def.kind, def]),
);

export function getEffectDefinition(
  kind: string,
): EffectDefinition | undefined {
  return effectRegistry.get(kind);
}

export function normalizeEffect(effect: LayerEffect): LayerEffect {
  const def = effectRegistry.get(effect.kind);
  if (!def) return effect;
  return def.normalize(effect);
}
