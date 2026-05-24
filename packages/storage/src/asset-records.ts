import type { Layer, Project } from "@pien-studio/types";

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
  if (layer.sourceUri?.startsWith("data:image/png")) return "image/png";
  if (layer.sourceUri?.startsWith("data:image/webp")) return "image/webp";
  return "image/jpeg";
}

export function chooseReusableAsset<T extends { blob: Blob }>(assets: T[], blob: Blob): T | undefined {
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

export function stripEmbeddedSourceUri(layer: Layer): Layer {
  return {
    ...layer,
    sourceUri: layer.sourceUri?.startsWith("data:image/") ? undefined : layer.sourceUri,
  };
}

export function buildAssetLinks(project: Project, updatedAt: string): AssetLinkRecordInput[] {
  return project.layers
    .filter((layer) => layer.assetId && isBinaryLayer(layer))
    .map((layer) => ({
      id: makeLinkId(project.id, layer.id),
      projectId: project.id,
      layerId: layer.id,
      assetId: layer.assetId as string,
      updatedAt,
    }));
}

export function collectProjectAssetIds(project: Project): Set<string> {
  return new Set(buildAssetLinks(project, new Date(0).toISOString()).map((link) => link.assetId));
}
