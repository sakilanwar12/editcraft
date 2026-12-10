import { ChangeDetectionStrategy, Component, Input, computed, signal } from '@angular/core';
import { renderToHTML } from '@unieditor/renderer';
import type { JSONContent, RichDocument } from '@unieditor/core';

/** Read-only Angular renderer: <rich-content [content]="doc" theme="light" /> */
@Component({
  selector: 'rich-content',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div class="ue-angular-render" [innerHTML]="html()"></div>',
  styles: [':host { display: block; }'],
})
export class RichContentComponent {
  readonly docSignal = signal<RichDocument | JSONContent | null>(null);
  readonly themeSignal = signal<'light' | 'dark'>('light');
  readonly hostClass = signal('');

  @Input()
  set content(value: RichDocument | JSONContent) {
    this.docSignal.set(value);
  }
  get content(): RichDocument | JSONContent | null {
    return this.docSignal();
  }

  @Input()
  set theme(value: 'light' | 'dark') {
    this.themeSignal.set(value);
  }
  get theme(): 'light' | 'dark' {
    return this.themeSignal();
  }

  @Input()
  set className(value: string) {
    this.hostClass.set(value);
  }

  readonly html = computed(() => {
    const doc = this.docSignal();
    if (!doc) return '';
    return renderToHTML(doc, { theme: this.themeSignal(), className: this.hostClass() });
  });
}
