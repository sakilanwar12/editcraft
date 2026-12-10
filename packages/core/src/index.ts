/**
 * @unieditor/core — framework-independent block editor engine.
 *
 * The same Editor class, schema and serializers power the React, Vue, Angular
 * and Vanilla integrations. Import "@unieditor/styles/editor.css" for chrome.
 */
export { createEditor } from './editor/instance';
export { EventEmitter } from './editor/events';
export { applyTheme, resolveTheme, watchSystemTheme } from './editor/theme';

export {
  CURRENT_SCHEMA_VERSION,
  createDocument,
  migrateDocument,
  registerMigration,
  validateDocument,
  normalizeJSON,
  cloneDocument,
  isRichDocument,
  getRegisteredMigrations,
  type Migration,
} from './schema/document';

export {
  documentToMarkdown,
  markdownToHTML,
  markdownToText,
} from './serialization/markdown';

export {
  createDataUrlUploadAdapter,
  uploadWithProgress,
  type UploadAdapter as UploadAdapterContract,
} from './uploads';

export {
  createBaseExtensions,
  applyNodeViews,
  baseExtensionNames,
} from './extensions/base';
export { Callout, CALLOUT_TYPES, type CalloutType } from './extensions/callout';
export { ToggleBlock } from './extensions/toggle';
export { ImageBlock, createUploadExtension, type ImageAlign } from './extensions/image';
export { CodeBlock, lowlight, LANGUAGE_LABELS } from './extensions/code-block';
export { Vimeo, HtmlEmbed, parseVideoUrl, type EmbedProvider } from './extensions/embed';

export {
  getTopLevelBlock,
  moveBlock,
  moveBlockToIndex,
  duplicateBlock,
  deleteBlock,
  insertBlock,
  getBlockLabel,
  type BuiltinBlock,
  type TopLevelBlock,
} from './commands/block';

export {
  createDefaultSlashCommands,
  filterSlashCommands,
  SLASH_CATEGORIES,
} from './ui/slash-commands';
export { icon, iconNames } from './ui/icons';
export { openPopover, openActionMenu, closeActivePopover, formatBytes } from './ui/dom';

export {
  defineNode,
  defineMark,
  defineExtension,
  defineSlashCommand,
  defineToolbarItem,
} from './extension-api';

export type {
  EditorOptions,
  EditorEventMap,
  EditorEventName,
  EditorEventHandler,
  RichEditorInstance,
  RichDocument,
  RichContent,
  JSONContent,
  ContentFormat,
  ThemeMode,
  ResolvedTheme,
  UploadAdapter,
  UploadContext,
  UploadResult,
  SelectionInfo,
  EditorStats,
  SlashCommandItem,
  SlashCommandContext,
  ToolbarItem,
  ToolbarConfig,
  AutosaveConfig,
} from './types';
export type { ToolbarActions } from './ui/toolbar';
export type { Extensions, NodeViewRenderer } from '@tiptap/core';
