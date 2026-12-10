import { describe, expect, it } from 'vitest';
import {
  CURRENT_SCHEMA_VERSION,
  createDocument,
  migrateDocument,
  normalizeJSON,
  registerMigration,
  getRegisteredMigrations,
  validateDocument,
} from '@unieditor/core';

describe('document schema', () => {
  it('creates a versioned empty document', () => {
    const doc = createDocument();
    expect(doc.type).toBe('doc');
    expect(doc.version).toBe(CURRENT_SCHEMA_VERSION);
    expect(doc.content).toEqual([{ type: 'paragraph' }]);
  });

  it('normalizes TipTap JSON without a version', () => {
    const doc = normalizeJSON({ type: 'doc', content: [{ type: 'paragraph' }] });
    expect(doc.version).toBe(CURRENT_SCHEMA_VERSION);
  });

  it('rejects invalid documents', () => {
    expect(() => validateDocument({ type: 'paragraph' })).toThrow(/type/);
    expect(() => validateDocument(null)).toThrow(/Invalid document/);
  });

  it('rejects documents from a newer schema', () => {
    expect(() => migrateDocument({ type: 'doc', version: 999, content: [] })).toThrow(/newer/);
  });

  it('registers migrations for future schema versions', () => {
    registerMigration(1, (doc) => ({ ...doc, version: 2, content: [{ type: 'paragraph' }] }));
    expect(getRegisteredMigrations()).toContain(1);
    const current = migrateDocument({ type: 'doc', version: 1, content: [] });
    expect(current.version).toBe(CURRENT_SCHEMA_VERSION);
  });
});
