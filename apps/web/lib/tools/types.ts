import type { ToolDefinition } from "@pien-studio/editor-core";

export type ToolUiDefinition = ToolDefinition & {
  iconName: string;
  cursor: string;
  labelKey: string;
};
