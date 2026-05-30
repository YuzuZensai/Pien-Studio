import {
  getAssetRefId,
  getLayerRuntimeSource,
  type Layer,
  type Project,
} from "@pien-studio/types";

export type AssetRecordInput = {
  existingId?: string;
  reusable?: { id: string; createdAt: string };
  fallbackId: string;
  mimeType: string;
  blob: Blob;
  hash: string;
  now: string;
};

export type AssetLinkRecordInput = {
  id: string;
  projectId: string;
  layerId: string;
  assetId: string;
  updatedAt: string;
};

export function makeLinkId(projectId: string, layerId: string): string {
  return `${projectId}:${layerId}`;
}

export function isBinaryLayer(layer: Layer): boolean {
  return layer.type === "raster" || layer.type === "sticker";
}

export function inferMimeType(layer: Layer): string {
  const sourceUri = getLayerRuntimeSource(layer);
  if (sourceUri?.startsWith("data:image/png")) return "image/png";
  if (sourceUri?.startsWith("data:image/webp")) return "image/webp";
  return "image/jpeg";
}

export function chooseReusableAsset<T extends { blob: Blob }>(
  assets: T[],
  blob: Blob,
): T | undefined {
  return assets.find((asset) => asset.blob.size === blob.size);
}

export function buildAssetRecord(input: AssetRecordInput) {
  return {
    id: input.existingId ?? input.reusable?.id ?? input.fallbackId,
    mimeType: input.mimeType,
    blob: input.blob,
    hash: input.hash,
    createdAt: input.reusable?.createdAt ?? input.now,
    updatedAt: input.now,
  };
}

export function stripRuntimeSource(layer: Layer): Layer {
  if (layer.type !== "raster" && layer.type !== "sticker") return layer;
  return {
    ...layer,
    runtimeSourceUri: undefined,
  };
}

export function buildAssetLinks(
  project: Project,
  updatedAt: string,
): AssetLinkRecordInput[] {
  return project.layers
    .filter(
      (layer) => getAssetRefId(getLayerAsset(layer)) && isBinaryLayer(layer),
    )
    .map((layer) => ({
      id: makeLinkId(project.id, layer.id),
      projectId: project.id,
      layerId: layer.id,
      assetId: getAssetRefId(getLayerAsset(layer)) as string,
      updatedAt,
    }));
}

export function collectProjectAssetIds(project: Project): Set<string> {
  return new Set(
    buildAssetLinks(project, new Date(0).toISOString()).map(
      (link) => link.assetId,
    ),
  );
}

function getLayerAsset(layer: Layer) {
  return layer.type === "raster" || layer.type === "sticker"
    ? layer.asset
    : undefined;
}
