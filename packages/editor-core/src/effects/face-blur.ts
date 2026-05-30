import type { FaceBlurEffect } from "@pien-studio/types";
import type { EffectDefinition } from "./registry";

function normalizeFaceBlur(effect: FaceBlurEffect): FaceBlurEffect {
  return {
    ...effect,
    amount: Math.max(4, Math.min(40, Math.round(effect.amount))),
    regions: effect.regions.map((region) => ({
      x: Number.isFinite(region.x) ? region.x : 0,
      y: Number.isFinite(region.y) ? region.y : 0,
      width: Math.max(1, Number.isFinite(region.width) ? region.width : 1),
      height: Math.max(1, Number.isFinite(region.height) ? region.height : 1),
      sourceWidth: Number.isFinite(region.sourceWidth ?? NaN)
        ? region.sourceWidth
        : undefined,
      sourceHeight: Number.isFinite(region.sourceHeight ?? NaN)
        ? region.sourceHeight
        : undefined,
      censorColor: region.censorColor,
    })),
  };
}

export const faceBlurDefinition: EffectDefinition = {
  kind: "face-blur",
  normalize: (effect) => normalizeFaceBlur(effect),
};
