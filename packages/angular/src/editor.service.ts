import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import type { RichDocument, RichEditorInstance } from '@unieditor/core';

export interface RichEditorDefaults {
  theme?: 'light' | 'dark' | 'system';
  upload?: import('@unieditor/core').UploadAdapter;
  extensions?: import('@unieditor/core').Extensions;
  toolbar?: boolean | import('@unieditor/core').ToolbarConfig;
}

export interface ContentChangeEvent {
  id: string;
  doc: RichDocument;
}

/**
 * App-wide editor configuration and cross-editor event stream.
 * Use it to share upload adapters, extensions and listen to all content changes.
 */
@Injectable({ providedIn: 'root' })
export class RichEditorService {
  private defaults = signal<RichEditorDefaults>({});
  readonly contentChanges$ = new Subject<ContentChangeEvent>();
  readonly ready$ = new Subject<RichEditorInstance>();

  configure(defaults: RichEditorDefaults): void {
    this.defaults.update((current) => ({ ...current, ...defaults }));
  }

  getDefaults(): RichEditorDefaults {
    return this.defaults();
  }

  emitContentChange(id: string, doc: RichDocument): void {
    this.contentChanges$.next({ id, doc });
  }

  emitReady(instance: RichEditorInstance): void {
    this.ready$.next(instance);
  }
}
