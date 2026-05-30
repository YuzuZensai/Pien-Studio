import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "fake-indexeddb/auto";
import {
  deleteProject,
  duplicateProject,
  getProjectById,
  loadProjects,
  saveProjects,
  upsertProject,
} from "./index";
import type { Project } from "@pien-studio/types";

const DB_NAME = "pien.db";
const DB_VERSION = 4;
const PROJECTS_STORE = "projects";
const ASSETS_STORE = "assets";
const ASSETS_BY_HASH_INDEX = "byHash";
const ASSET_LINKS_STORE = "assetLinks";
const LINKS_BY_PROJECT_INDEX = "byProjectId";
const LINKS_BY_ASSET_INDEX = "byAssetId";

function ensureSchema(db: IDBDatabase) {
  if (!db.objectStoreNames.contains(PROJECTS_STORE)) {
    db.createObjectStore(PROJECTS_STORE, { keyPath: "id" });
  }

  if (!db.objectStoreNames.contains(ASSETS_STORE)) {
    const assetsStore = db.createObjectStore(ASSETS_STORE, { keyPath: "id" });
    assetsStore.createIndex(ASSETS_BY_HASH_INDEX, "hash", { unique: false });
  }

  if (!db.objectStoreNames.contains(ASSET_LINKS_STORE)) {
    const linksStore = db.createObjectStore(ASSET_LINKS_STORE, {
      keyPath: "id",
    });
    linksStore.createIndex(LINKS_BY_PROJECT_INDEX, "projectId", {
      unique: false,
    });
    linksStore.createIndex(LINKS_BY_ASSET_INDEX, "assetId", { unique: false });
  }
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function seedProject(project: Project): Promise<void> {
  const openRequest = indexedDB.open(DB_NAME, DB_VERSION);
  openRequest.onupgradeneeded = () => ensureSchema(openRequest.result);
  const db = await requestToPromise(openRequest);
  const tx = db.transaction(PROJECTS_STORE, "readwrite");
  await requestToPromise(tx.objectStore(PROJECTS_STORE).put(project));
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  db.close();
}

async function readRawProject(projectId: string): Promise<Project | undefined> {
  const openRequest = indexedDB.open(DB_NAME, DB_VERSION);
  openRequest.onupgradeneeded = () => ensureSchema(openRequest.result);
  const db = await requestToPromise(openRequest);
  const tx = db.transaction(PROJECTS_STORE, "readonly");
  const record = (await requestToPromise(
    tx.objectStore(PROJECTS_STORE).get(projectId),
  )) as Project | undefined;
  db.close();
  return record;
}

async function readStoreCount(storeName: string): Promise<number> {
  const openRequest = indexedDB.open(DB_NAME, DB_VERSION);
  openRequest.onupgradeneeded = () => ensureSchema(openRequest.result);
  const db = await requestToPromise(openRequest);
  const tx = db.transaction(storeName, "readonly");
  const count = await requestToPromise(tx.objectStore(storeName).count());
  db.close();
  return count;
}

async function resetDatabase(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

function makeMalformedProject(id: string): Project {
  const now = new Date().toISOString();
  return {
    id,
    title: "seed",
    createdAt: now,
    updatedAt: now,
    aspectRatio: "4:5",
    canvas: { width: 1200, height: 1200, unit: "px" },
    layers: [
      {
        id: "layer-1",
        type: "raster",
        asset: null,
        x: 10,
        y: 10,
        width: 10.4,
        height: 11.6,
        scale: 0,
        rotation: 720.4,
        opacity: 0.75,
        visible: true,
        effects: [],
      },
    ],
  };
}

function makeFaceBlurProject(id: string): Project {
  const now = new Date().toISOString();
  return {
    id,
    title: "faceblur",
    createdAt: now,
    updatedAt: now,
    aspectRatio: "4:5",
    canvas: { width: 1200, height: 1500, unit: "px" },
    layers: [
      {
        id: "image-faceblur",
        type: "raster",
        asset: null,
        x: 30,
        y: 40,
        width: 600,
        height: 800,
        scale: 1,
        rotation: 0,
        opacity: 1,
        visible: true,
        effects: [
          {
            kind: "face-blur",
            enabled: true,
            method: "gaussian",
            amount: 14,
            regions: [{ x: 120, y: 160, width: 180, height: 200 }],
          },
        ],
      },
    ],
  };
}

function makeAssetProject(
  id: string,
  sourceUri = "data:image/png;base64,aGVsbG8=",
): Project {
  const now = new Date().toISOString();
  return {
    id,
    title: id,
    createdAt: now,
    updatedAt: now,
    aspectRatio: "1:1",
    canvas: { width: 100, height: 100, unit: "px" },
    layers: [
      {
        id: "image-1",
        type: "raster",
        asset: { kind: "inline", uri: sourceUri },
        x: 0,
        y: 0,
        width: 10,
        height: 10,
        scale: 1,
        rotation: 0,
        opacity: 1,
        visible: true,
        effects: [],
      },
    ],
  };
}

describe("storage read flows", () => {
  beforeEach(async () => {
    await resetDatabase();
    vi.spyOn(URL, "createObjectURL").mockImplementation(
      (obj: Blob | MediaSource) =>
        `blob:test-${"size" in obj ? obj.size : "media"}`,
    );
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loadProjects hydrates normalized values without persisting writes", async () => {
    const source = makeMalformedProject("project-load");
    await seedProject(source);

    const byId = await getProjectById(source.id);
    expect(byId?.canvas.height).toBe(1200);
    expect(byId?.layers[0]?.height).toBe(12);

    const rawAfterById = await readRawProject(source.id);
    expect(rawAfterById?.layers[0]?.height).toBe(11.6);

    const loaded = await loadProjects();
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.canvas.width).toBe(1200);
    expect(loaded[0]?.layers[0]?.width).toBe(10);
    expect(loaded[0]?.layers[0]?.height).toBe(12);

    const raw = await readRawProject(source.id);
    expect(raw?.canvas.width).toBe(1200);
    expect(raw?.layers[0]?.width).toBe(10.4);
    expect(raw?.layers[0]?.height).toBe(11.6);
  });

  it("loads projects with face-blur effect through storage and normalize flow", async () => {
    const source = makeFaceBlurProject("project-faceblur");
    await seedProject(source);

    const loaded = await getProjectById(source.id);
    const effect = loaded?.layers[0]?.effects.find(
      (e) => e.kind === "face-blur",
    );
    expect(effect).toBeDefined();
    const region = effect?.kind === "face-blur" ? effect.regions[0] : undefined;
    expect(region?.x).toBe(120);
    expect(region?.sourceWidth).toBeUndefined();
    expect(region?.sourceHeight).toBeUndefined();

    const listed = await loadProjects();
    const listedEffect = listed
      .find((p) => p.id === source.id)
      ?.layers[0]?.effects.find((e) => e.kind === "face-blur");
    const listedRegion =
      listedEffect?.kind === "face-blur" ? listedEffect.regions[0] : undefined;
    expect(listedRegion?.width).toBe(180);
    expect(listedRegion?.sourceWidth).toBeUndefined();
    expect(listedRegion?.sourceHeight).toBeUndefined();
  }, 15_000);

  it("persists embedded raster images as assets and hydrates object URLs", async () => {
    await upsertProject(makeAssetProject("asset-project"));

    const raw = await readRawProject("asset-project");
    expect(
      raw?.layers[0]?.type === "raster" ? raw.layers[0].asset?.kind : undefined,
    ).toBe("stored");
    expect(
      raw?.layers[0]?.type === "raster"
        ? raw.layers[0].runtimeSourceUri
        : undefined,
    ).toBeUndefined();
    expect(await readStoreCount(ASSETS_STORE)).toBe(1);
    expect(await readStoreCount(ASSET_LINKS_STORE)).toBe(1);

    const loaded = await getProjectById("asset-project");
    expect(
      loaded?.layers[0]?.type === "raster"
        ? loaded.layers[0].runtimeSourceUri
        : undefined,
    ).toMatch(/^blob:test-/);
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("duplicates projects with new ids while reusing persisted asset content", async () => {
    await upsertProject(makeAssetProject("source-project"));
    const copy = await duplicateProject("source-project");

    expect(copy?.id).not.toBe("source-project");
    expect(copy?.title).toBe("source-project Copy");
    expect(copy?.layers[0]?.id).not.toBe("image-1");
    expect(await readStoreCount(PROJECTS_STORE)).toBe(2);
    expect(await readStoreCount(ASSETS_STORE)).toBe(1);
    expect(await readStoreCount(ASSET_LINKS_STORE)).toBe(2);
  });

  it("deletes projects and cleans orphaned assets", async () => {
    await upsertProject(makeAssetProject("delete-project"));
    expect(await readStoreCount(ASSETS_STORE)).toBe(1);

    await deleteProject("delete-project");

    expect(await getProjectById("delete-project")).toBeNull();
    expect(await readStoreCount(PROJECTS_STORE)).toBe(0);
    expect(await readStoreCount(ASSET_LINKS_STORE)).toBe(0);
    expect(await readStoreCount(ASSETS_STORE)).toBe(0);
  });

  it("saveProjects prunes projects not in the replacement list", async () => {
    const keep = makeAssetProject("keep-project");
    const drop = makeAssetProject(
      "drop-project",
      "data:image/png;base64,ZHJvcA==",
    );
    await upsertProject(keep);
    await upsertProject(drop);

    await saveProjects([{ ...keep, title: "kept" }]);

    const projects = await loadProjects();
    expect(projects.map((project) => project.id)).toEqual(["keep-project"]);
    expect(projects[0]?.title).toBe("kept");
    expect(await readStoreCount(PROJECTS_STORE)).toBe(1);
    expect(await readStoreCount(ASSET_LINKS_STORE)).toBe(1);
    expect(await readStoreCount(ASSETS_STORE)).toBe(1);
  });
});
