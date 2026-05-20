export type ToolInteractionMode =
  | "select"    // can select and drag layers
  | "pan"       // pans the viewport, no layer interaction
  | "paint"     // pixel-level tool, fires onLayerClick with canvas coords
  | "annotate"; // select-only, no drag (eg. face-blur region picking)

export type ToolDefinition = {
  id: string;
  interactionMode: ToolInteractionMode;
  allowsLayerDrag: boolean;
  allowsLayerResize: boolean;
  allowsLayerRotate: boolean;
};

const definitions: ToolDefinition[] = [
  {
    id: "pointer",
    interactionMode: "select",
    allowsLayerDrag: true,
    allowsLayerResize: true,
    allowsLayerRotate: true,
  },
  {
    id: "hand",
    interactionMode: "pan",
    allowsLayerDrag: false,
    allowsLayerResize: false,
    allowsLayerRotate: false,
  },
  {
    id: "face",
    interactionMode: "annotate",
    allowsLayerDrag: false,
    allowsLayerResize: false,
    allowsLayerRotate: false,
  },
  {
    id: "fill",
    interactionMode: "paint",
    allowsLayerDrag: false,
    allowsLayerResize: false,
    allowsLayerRotate: false,
  },
  {
    id: "brush",
    interactionMode: "paint",
    allowsLayerDrag: false,
    allowsLayerResize: false,
    allowsLayerRotate: false,
  },
];

const toolRegistry = new Map<string, ToolDefinition>(
  definitions.map((def) => [def.id, def]),
);

export function getToolDefinition(id: string): ToolDefinition | undefined {
  return toolRegistry.get(id);
}

export function getAllTools(): ToolDefinition[] {
  return definitions;
}

export type EditorToolId = (typeof definitions)[number]["id"];
