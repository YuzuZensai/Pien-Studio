import { describe, expect, it } from "vitest";
import { ProjectFileSchema, ProjectSchema } from "./index";

describe("types schemas", () => {
  it("validates project shape", () => {
    const result = ProjectSchema.safeParse({
      id: "p1",
      title: "test",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      aspectRatio: "4:5",
      canvas: { width: 1080, height: 1350, unit: "px" },
      layers: [],
    });
    expect(result.success).toBe(true);
  });

  it("validates versioned project file envelope", () => {
    const now = new Date().toISOString();
    const result = ProjectFileSchema.safeParse({
      format: "pien.project",
      version: 2,
      exportedAt: now,
      app: { name: "pien.studio", platform: "web" },
      project: {
        id: "p1",
        title: "test",
        createdAt: now,
        updatedAt: now,
        aspectRatio: "4:5",
        canvas: { width: 1080, height: 1350, unit: "px" },
        layers: [],
      },
      assets: [],
      history: { checkpointCount: 0 },
    });
    expect(result.success).toBe(true);
  });
});
