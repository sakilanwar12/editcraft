import { Component, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { createDataUrlUploadAdapter } from '@unieditor/core';
import type { RichDocument, RichEditorInstance } from '@unieditor/core';
import { RichContentComponent, RichEditorComponent } from '@unieditor/angular';
import { advancedExtensions, advancedSlashCommands } from '@unieditor/extensions';

const sample = `
<h1>Angular, signals and forms</h1>
<p>This playground uses the standalone <code>rich-editor</code> component with <code>ngModel</code> (ControlValueAccessor) and Angular signals.</p>
<blockquote><p>The same document, the same schema, the same serializers.</p></blockquote>
<h2>Reactive Forms ready</h2>
<p>The component implements <code>ControlValueAccessor</code>, so it works with template-driven and reactive forms.</p>
<aside class="ue-callout" data-callout-type="warning"><span class="ue-callout-icon">⚠</span><div class="ue-callout-content"><p>Angular 17+ standalone components, signals and RxJS are all supported.</p></div></aside>
`;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, RichEditorComponent, RichContentComponent],
  template: `
    <div class="page" [attr.data-page-theme]="theme()">
      <header class="page-header">
        <div>
          <p class="eyebrow">&#64;unieditor/angular</p>
          <h1>Angular playground</h1>
          <p class="lede">
            Standalone component, <code>ngModel</code> / ControlValueAccessor, signals, RxJS events and the universal
            read-only renderer.
          </p>
        </div>
        <div class="header-actions">
          <button class="btn" (click)="theme.set(theme() === 'dark' ? 'light' : 'dark')">
            {{ theme() === 'dark' ? 'Light theme' : 'Dark theme' }}
          </button>
          <button class="btn" (click)="readonly.set(!readonly())">
            {{ readonly() ? 'Make editable' : 'Read-only' }}
          </button>
          <button class="btn btn-primary" (click)="save()">Save</button>
        </div>
      </header>

      <main class="layout">
        <section>
          <rich-editor
            [ngModel]="doc()"
            (ngModelChange)="doc.set($event)"
            [placeholder]="'Start writing, or type / for blocks…'"
            [theme]="theme()"
            [editable]="!readonly()"
            [upload]="upload"
            [extensions]="extensions"
            [slashCommands]="slashCommands"
            [minHeight]="420"
            (contentChange)="doc.set($event)"
            (ready)="onReady($event)"
          />
          <p class="hint">Tip: the component exposes the full editor API through its template reference.</p>
        </section>

        <aside class="preview-panel">
          <div class="preview-tabs">
            @for (item of tabs; track item) {
              <button class="tab" [class.is-active]="tab() === item" (click)="tab.set(item)">
                {{ item === 'render' ? 'Read-only' : item.toUpperCase() }}
              </button>
            }
          </div>
          @if (tab() === 'render') {
            <div class="rendered">
              @if (doc()) {
                <rich-content [content]="doc()!" [theme]="theme()" />
              }
            </div>
          } @else {
            <pre class="output">{{ output() }}</pre>
          }
        </aside>
      </main>
    </div>
  `,
})
export class AppComponent {
  readonly editor = viewChild(RichEditorComponent);
  readonly doc = signal<RichDocument | null>(null);
  readonly theme = signal<'light' | 'dark'>('light');
  readonly readonly = signal(false);
  readonly tab = signal<'json' | 'html' | 'markdown' | 'render'>('json');
  readonly tabs = ['json', 'html', 'markdown', 'render'] as const;

  readonly upload = createDataUrlUploadAdapter();
  readonly extensions = advancedExtensions();
  readonly slashCommands = advancedSlashCommands;

  readonly output = computed(() => {
    const current = this.doc();
    switch (this.tab()) {
      case 'json':
        return JSON.stringify(current, null, 2);
      case 'html':
        return this.editor()?.getHTML() ?? '';
      case 'markdown':
        return this.editor()?.getMarkdown() ?? '';
      default:
        return '';
    }
  });

  onReady(instance: RichEditorInstance): void {
    if (!this.doc()) this.doc.set(instance.getContent());
  }

  save(): void {
    const content = this.doc();
    if (!content) return;
    localStorage.setItem('unieditor:angular', JSON.stringify(content));
  }
}
