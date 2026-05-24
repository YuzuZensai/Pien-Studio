import type { LayerEffect } from "@pien-studio/types";

export type EffectRenderContext = {
  ctx: CanvasRenderingContext2D;
  image: HTMLImageElement;
  targetWidth: number;
  targetHeight: number;
};

export type EffectRenderer = {
  kind: LayerEffect["kind"];
  /** Renders the effect onto the canvas. Called after the base image is drawn. */
  render: (context: EffectRenderContext, effect: LayerEffect) => void;
  /** Renders the full layer (image + effect). Called instead of a plain drawImage. */
  renderLayer: (context: EffectRenderContext, effect: LayerEffect) => void;
};
