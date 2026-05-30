import { describe, expect, it } from "vitest";
import type { Layer, Project } from "@pien-studio/types";
import {
  buildAssetLinks,
  buildAssetRecord,
  chooseReusableAsset,
  collectProjectAssetIds,
  inferMimeType,
  isBinaryLayer,
  makeLinkId,
  stripRuntimeSource,
} from "./asset-records";

function layer(partial: Partial<Layer> = {}): Layer {
  return {
    id: "layer-1",
    type: "raster",
    asset: null,
    x: 0,
    y: 0,
    width: 10,
    height: 10,
    scale: 1,
    rotation: 0,
    opacity: 1,
    visible: true,
    effects: [],
    ...partial,
  } as Layer;
}

function project(layers: Layer[]): Project {
  return {
    id: "project-1",
    title: "Project",
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-02T00:00:00.000Z",
    canvas: { width: 100, height: 100, unit: "px" },
    aspectRatio: "1:1",
    layers,
  };
}

describe("asset record helpers", () => {
  it("identifies binary layers and infers mime types", () => {
    expect(isBinaryLayer(layer({ type: "raster" }))).toBe(true);
    expect(isBinaryLayer(layer({ type: "sticker" }))).toBe(true);
    expect(isBinaryLayer(layer({ type: "text" }))).toBe(false);
    expect(
      inferMimeType(
        layer({ asset: { kind: "inline", uri: "data:image/png;base64,a" } }),
      ),
    ).toBe("image/png");
    expect(
      inferMimeType(
        layer({ asset: { kind: "inline", uri: "data:image/webp;base64,a" } }),
      ),
    ).toBe("image/webp");
    expect(
      inferMimeType(
        layer({ asset: { kind: "remote", uri: "https://example.com/image" } }),
      ),
    ).toBe("image/jpeg");
  });

  it("chooses reusable assets by blob size", () => {
    const small = new Blob(["a"]);
    const large = new Blob(["larger"]);
    expect(
      chooseReusableAsset(
        [
          { id: "small", blob: small },
          { id: "large", blob: large },
        ],
        new Blob(["b"]),
      )?.id,
    ).toBe("small");
    expect(
      chooseReusableAsset([{ id: "small", blob: small }], large),
    ).toBeUndefined();
  });

  it("builds stable asset records with precedence for existing and reusable ids", () => {
    const blob = new Blob(["image"], { type: "image/png" });
    expect(
      buildAssetRecord({
        existingId: "existing",
        fallbackId: "new",
        mimeType: "image/png",
        blob,
        hash: "h",
        now: "now",
      }).id,
    ).toBe("existing");
    expect(
      buildAssetRecord({
        reusable: { id: "reused", createdAt: "then" },
        fallbackId: "new",
        mimeType: "image/png",
        blob,
        hash: "h",
        now: "now",
      }),
    ).toMatchObject({
      id: "reused",
      createdAt: "then",
      updatedAt: "now",
    });
  });

  it("builds asset links only for binary layers with assets", () => {
    const source = project([
      layer({ id: "raster", asset: { kind: "stored", id: "asset-r" } }),
      layer({
        id: "text",
        type: "text",
        text: "Text",
        fontFamily: "system-ui",
        fontSize: 12,
        color: "#000",
      }),
      layer({
        id: "sticker",
        type: "sticker",
        asset: { kind: "stored", id: "asset-s" },
      }),
      layer({ id: "empty" }),
    ]);

    expect(makeLinkId("project-1", "raster")).toBe("project-1:raster");
    expect(buildAssetLinks(source, "now")).toEqual([
      {
        id: "project-1:raster",
        projectId: "project-1",
        layerId: "raster",
        assetId: "asset-r",
        updatedAt: "now",
      },
      {
        id: "project-1:sticker",
        projectId: "project-1",
        layerId: "sticker",
        assetId: "asset-s",
        updatedAt: "now",
      },
    ]);
    expect(collectProjectAssetIds(source)).toEqual(
      new Set(["asset-r", "asset-s"]),
    );
  });

  it("strips runtime source uris", () => {
    const stripped = stripRuntimeSource(
      layer({ runtimeSourceUri: "blob:local" }),
    );
    expect(
      stripped.type === "raster" ? stripped.runtimeSourceUri : undefined,
    ).toBeUndefined();
  });
});
