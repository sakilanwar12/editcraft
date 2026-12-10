import { Mark, Node, Extension, type MarkConfig, type NodeConfig, type ExtensionConfig } from '@tiptap/core';
import type { SlashCommandItem, ToolbarItem } from './types';

/**
 * Authoring helpers for third-party extensions. These are thin, typed wrappers
 * around TipTap's factories and keep extension code framework-independent.
 */
export function defineNode(options: Partial<NodeConfig> & { name: string }): Node {
  return Node.create(options);
}

export function defineMark(options: Partial<MarkConfig> & { name: string }): Mark {
  return Mark.create(options);
}

export function defineExtension(options: Partial<ExtensionConfig> & { name: string }): Extension {
  return Extension.create(options);
}

export function defineSlashCommand(item: SlashCommandItem): SlashCommandItem {
  return item;
}

export function defineToolbarItem(item: ToolbarItem): ToolbarItem {
  return item;
}
