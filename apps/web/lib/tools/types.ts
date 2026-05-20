import type { ToolDefinition } from "@pien-studio/editor-core";

export type ToolUiDefinition = ToolDefinition & {
  /** Lucide icon component name (resolved at render time) */
  iconName: string;
  /** CSS cursor when this tool is active */
  cursor: string;
  /** i18n key for the toolbar label */
  labelKey: string;
};
