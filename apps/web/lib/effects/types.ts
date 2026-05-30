import type { LayerEffect } from "@pien-studio/types";

export type EffectRenderContext = {
  ctx: CanvasRenderingContext2D;
  image: HTMLImageElement;
  targetWidth: number;
  targetHeight: number;
};

export type EffectRenderer = {
  kind: LayerEffect["kind"];
  render: (context: EffectRenderContext, effect: LayerEffect) => void;
  renderLayer: (context: EffectRenderContext, effect: LayerEffect) => void;
};
