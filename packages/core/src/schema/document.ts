import type { JSONContent, RichContent, RichDocument } from '../types';

export const CURRENT_SCHEMA_VERSION = 1;

export type Migration = (doc: RichDocument) => RichDocument;
const migrations = new Map<number, Migration>();

/**
 * Register a migration from an older schema version to version + 1.
 * Migrations are chained automatically by migrateDocument().
 */
export function registerMigration(fromVersion: number, migration: Migration): void {
  if (fromVersion < 1) throw new Error('[unieditor] fromVersion must be >= 1');
  migrations.set(fromVersion, migration);
}

export function getRegisteredMigrations(): number[] {
  return [...migrations.keys()].sort((a, b) => a - b);
}

export function isRichDocument(value: unknown): value is RichDocument {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<RichDocument>;
  return candidate.type === 'doc' && Array.isArray(candidate.content) && typeof candidate.version === 'number';
}

export function normalizeJSON(content: JSONContent): RichDocument {
  const version = typeof (content as RichDocument).version === 'number' ? (content as RichDocument).version : CURRENT_SCHEMA_VERSION;
  return {
    type: 'doc',
    version,
    content: Array.isArray(content.content) ? content.content : [],
  };
}

/** Validate a document envelope. Throws on structurally invalid input. */
export function validateDocument(value: unknown): RichDocument {
  if (!value || typeof value !== 'object') throw new Error('[unieditor] Invalid document: expected an object');
  const doc = value as RichDocument;
  if (doc.type !== 'doc') throw new Error('[unieditor] Invalid document: `type` must be "doc"');
  if (!Array.isArray(doc.content)) throw new Error('[unieditor] Invalid document: `content` must be an array');
  return normalizeJSON(doc);
}

/**
 * Migrate a document to the current schema version.
 * Unknown future versions are rejected rather than silently mangled.
 */
export function migrateDocument(value: unknown): RichDocument {
  let doc = validateDocument(value);
  if (doc.version > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `[unieditor] Document schema v${doc.version} is newer than this editor (v${CURRENT_SCHEMA_VERSION}). Upgrade @unieditor/core.`,
    );
  }
  let guard = 0;
  while (doc.version < CURRENT_SCHEMA_VERSION) {
    const migration = migrations.get(doc.version);
    if (!migration) {
      throw new Error(
        `[unieditor] No migration registered from schema v${doc.version}. Register one with registerMigration().`,
      );
    }
    const next = migration(doc);
    if (next.version <= doc.version) {
      throw new Error(`[unieditor] Migration from v${doc.version} must increase the version`);
    }
    doc = validateDocument(next);
    if (++guard > 100) throw new Error('[unieditor] Migration loop detected');
  }
  return doc;
}

/** Create an empty, versioned document. */
export function createDocument(content: JSONContent[] = [{ type: 'paragraph' }]): RichDocument {
  return { type: 'doc', version: CURRENT_SCHEMA_VERSION, content };
}

/** Deep-clone a document so consumers cannot mutate editor-owned state. */
export function cloneDocument(doc: RichDocument): RichDocument {
  return typeof structuredClone === 'function'
    ? structuredClone(doc)
    : (JSON.parse(JSON.stringify(doc)) as RichDocument);
}

/** Coerce any supported input into a plain TipTap JSON document. */
export function toTiptapJSON(content: RichContent): JSONContent {
  if (typeof content === 'string' || typeof content === 'object') {
    return content as JSONContent;
  }
  return createDocument();
}
