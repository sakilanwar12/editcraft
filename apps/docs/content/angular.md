# Angular integration

`@unieditor/angular` supports Angular 17+ with standalone components, signals, RxJS and Reactive Forms.

## Standalone component

```ts
import { Component } from '@angular/core';
import { RichEditorComponent } from '@unieditor/angular';

@Component({
  selector: 'app-editor',
  standalone: true,
  imports: [RichEditorComponent],
  template: `
    <rich-editor
      [content]="doc"
      placeholder="Start writing…"
      theme="light"
      (contentChange)="handleChange($event)"
    />
  `,
})
export class EditorComponent {
  doc = null;
  handleChange(content: unknown) {
    console.log(content);
  }
}
```

## ngModel and Reactive Forms

`RichEditorComponent` implements `ControlValueAccessor`:

```html
<rich-editor [(ngModel)]="doc" name="body" />
```

```ts
form = new FormGroup({ body: new FormControl(null) });
```

```html
<form [formGroup]="form"><rich-editor formControlName="body" /></form>
```

## Signals and RxJS

- `contentSignal()` — current document as an Angular signal
- `editorSignal()` — the editor instance
- `isReady()` — readiness signal
- `RichEditorService.contentChanges$` — RxJS stream across editors

## Service

```ts
constructor(private editors: RichEditorService) {
  editors.configure({ theme: 'dark', upload: myAdapter });
  editors.contentChanges$.subscribe(({ doc }) => save(doc));
}
```

## Custom Angular blocks

```ts
import { createAngularBlockRenderer } from '@unieditor/angular';

const nodeViews = {
  myBlock: createAngularBlockRenderer(MyBlockComponent, inject(EnvironmentInjector)),
};
```

The component may declare `node`, `editor` and `selected` inputs.

## Read-only rendering

```html
<rich-content [content]="doc" theme="light" />
```
