import {
  PRESET_CANVAS_SIZES,
  type AspectRatio,
  type Project,
} from "@pien-studio/types";

const DEFAULT_ASPECT: AspectRatio = "4:5";

function defaultCanvas(aspect: AspectRatio) {
  const preset =
    PRESET_CANVAS_SIZES.find((p) => p.value === aspect) ??
    PRESET_CANVAS_SIZES[1];
  return { width: preset.width, height: preset.height, unit: "px" as const };
}

export function createProject(
  title: string,
  aspect: AspectRatio = DEFAULT_ASPECT,
): Project {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title,
    createdAt: now,
    updatedAt: now,
    canvas: defaultCanvas(aspect),
    aspectRatio: aspect,
    layers: [],
  };
}

export function setCanvasSize(
  project: Project,
  width: number,
  height: number,
  unit: "px" | "in" | "cm" = "px",
): Project {
  return {
    ...project,
    canvas: {
      width: Math.max(1, Math.round(width)),
      height: Math.max(1, Math.round(height)),
      unit,
    },
    updatedAt: new Date().toISOString(),
  };
}
