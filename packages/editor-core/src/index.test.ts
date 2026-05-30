import { describe, expect, it } from "vitest";
import {
  addLayer,
  createLayer,
  createProject,
  moveLayer,
  removeLayer,
  reorderLayer,
  setEffectEnabled,
  setLayerEffect,
  setLayerVisible,
  normalizeProject,
  parseProjectFile,
  serializeProjectFile,
  setCanvasSize,
  updateLayerTransform,
} from "./index";
import type { Layer, LayerType } from "@pien-studio/types";

function makeLayer(id: string, type: LayerType = "raster"): Layer {
  return createLayer(type, { id, x: 0, y: 0 });
}

describe("editor-core", () => {
  it("creates project with defaults", () => {
    const project = createProject("new");
    expect(project.title).toBe("new");
    expect(project.aspectRatio).toBe("4:5");
    expect(project.layers).toHaveLength(0);
  });

  it("adds a new layer and updates timestamp", () => {
    const project = createProject("new");
    const updated = addLayer(project, makeLayer("l1"));

    expect(updated.layers).toHaveLength(1);
    expect(updated.layers[0]?.id).toBe("l1");
    expect(updated.updatedAt >= project.updatedAt).toBe(true);
  });

  it("moves a layer by delta", () => {
    const project = addLayer(createProject("move"), {
      ...makeLayer("l1", "sticker"),
      x: 10,
      y: 20,
    });

    const moved = moveLayer(project, "l1", { dx: 15, dy: -5 });
    expect(moved.layers[0]?.x).toBe(25);
    expect(moved.layers[0]?.y).toBe(15);
  });

  it("updates transform fields", () => {
    const project = addLayer(
      createProject("transform"),
      makeLayer("l1", "text"),
    );

    const updated = updateLayerTransform(project, "l1", {
      scale: 1.35,
      rotation: 22,
    });
    expect(updated.layers[0]?.scale).toBe(1.35);
    expect(updated.layers[0]?.rotation).toBe(22);
  });

  it("reorders layer to the front", () => {
    const base = createProject("reorder");
    const withFirst = addLayer(base, makeLayer("l1", "text"));
    const withSecond = addLayer(withFirst, makeLayer("l2", "sticker"));

    const reordered = reorderLayer(withSecond, "l1", 1);
    expect(reordered.layers.map((layer) => layer.id)).toEqual(["l2", "l1"]);
  });

  it("preserves project identity for missing layers and unchanged transforms", () => {
    const project = addLayer(createProject("noop"), makeLayer("l1"));

    expect(removeLayer(project, "missing")).toBe(project);
    expect(moveLayer(project, "l1", { dx: 0, dy: 0 })).toBe(project);
    expect(updateLayerTransform(project, "l1", { x: 0, y: 0 })).toBe(project);
    expect(reorderLayer(project, "l1", 0)).toBe(project);
  });

  it("normalizes effects before writing them to layers", () => {
    const project = addLayer(createProject("effects"), makeLayer("l1"));
    const updated = setLayerEffect(project, "l1", {
      kind: "face-blur",
      enabled: true,
      method: "gaussian",
      amount: 99,
      regions: [{ x: Number.NaN, y: 3, width: 0, height: Number.NaN }],
    });

    expect(updated.layers[0]?.effects[0]).toEqual({
      kind: "face-blur",
      enabled: true,
      method: "gaussian",
      amount: 40,
      regions: [
        {
          x: 0,
          y: 3,
          width: 1,
          height: 1,
          sourceWidth: undefined,
          sourceHeight: undefined,
          censorColor: undefined,
        },
      ],
    });
  });

  it("does not create changes for unchanged layer visibility or effect enabled state", () => {
    const project = setLayerEffect(
      addLayer(createProject("visibility"), makeLayer("l1")),
      "l1",
      {
        kind: "face-blur",
        enabled: true,
        method: "pixelate",
        amount: 12,
        regions: [],
      },
    );

    expect(setLayerVisible(project, "l1", true)).toBe(project);
    expect(setEffectEnabled(project, "l1", "face-blur", true)).toBe(project);
  });

  it("normalizes project geometry and layer fields", () => {
    const project = addLayer(createProject("normalize"), {
      ...makeLayer("l1"),
      width: 10.4,
      height: 0,
      scale: Number.NaN,
      rotation: Number.NaN,
      opacity: 4,
    });
    const normalized = normalizeProject({
      ...project,
      canvas: { width: 0.2, height: 20.6, unit: "px" },
    });

    expect(normalized.canvas).toEqual({ width: 1, height: 21, unit: "px" });
    expect(normalized.layers[0]).toMatchObject({
      width: 10,
      height: 1,
      scale: 1,
      rotation: 0,
      opacity: 1,
    });
  });

  it("serializes and parses project files with normalized projects", () => {
    const project = addLayer(createProject("file"), {
      ...makeLayer("l1"),
      width: 3.8,
    });
    const raw = serializeProjectFile(project, { checkpointCount: 2 });
    const parsed = parseProjectFile(raw);

    expect(JSON.parse(raw).history.checkpointCount).toBe(2);
    expect(parsed.ok).toBe(true);
    expect(parsed.ok ? parsed.project.layers[0]?.width : undefined).toBe(4);
    expect(parseProjectFile("not json")).toEqual({
      ok: false,
      error: "Invalid JSON",
    });
    expect(parseProjectFile(JSON.stringify({ format: "wrong" }))).toEqual({
      ok: false,
      error: "Invalid project format",
    });
  });

  it("sets canvas size with clamped rounded dimensions", () => {
    const project = createProject("canvas");
    expect(setCanvasSize(project, 0, 12.6, "cm").canvas).toEqual({
      width: 1,
      height: 13,
      unit: "cm",
    });
  });
});
