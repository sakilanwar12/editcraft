# @unieditor/angular

Angular 17+ integration for UniEditor.

```ts
import { RichEditorComponent, RichContentComponent } from '@unieditor/angular';

@Component({
  standalone: true,
  imports: [RichEditorComponent, RichContentComponent],
  template: `
    <rich-editor [content]="doc" (contentChange)="doc = $event" />
    <rich-content [content]="doc" />
  `,
})
export class PageComponent {
  doc = null;
}
```

- Standalone components with signals
- `ControlValueAccessor` for `ngModel` and Reactive Forms
- `RichEditorService` with RxJS `contentChanges$`
- `createAngularBlockRenderer()` for custom Angular blocks
- Read-only `<rich-content>` renderer

Peer dependencies: `@angular/core`, `@angular/common`, `@angular/forms` (>=17), `rxjs`.
