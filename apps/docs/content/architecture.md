# Core architecture

```
@unieditor/core  ──►  TipTap 3 / ProseMirror
      ▲
      ├── @unieditor/react      (React 18/19, Next.js)
      ├── @unieditor/vue        (Vue 3, Nuxt)
      ├── @unieditor/angular    (Angular 17+, standalone)
      ├── @unieditor/extensions (advanced blocks)
      └── @unieditor/renderer   (JSON → semantic HTML)
```

The core owns **everything** that affects the document:

- the ProseMirror schema and extension list
- commands and keyboard shortcuts
- JSON/HTML/Markdown/Text serialization
- upload adapter contract
- toolbar, slash menu, bubble menu and block gutter (plain DOM)
- theme resolution and accessibility attributes

Framework packages only own **mounting and lifecycle**:

- create/destroy the editor in the framework lifecycle
- map props/events to the universal API
- expose framework-native refs, composables, signals and forms integration
- register framework node views for custom blocks

Because the schema is identical everywhere, a document created in React can be opened in Vue, Angular or vanilla JavaScript with no conversion.

## Package boundaries

`core` never imports a framework. `extensions` never imports a framework. `renderer` depends only on core types. Framework packages never contain schema or serialization logic.

## Document format

```json
{
  "version": 1,
  "type": "doc",
  "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": "Hello" }] }]
}
```

`version` enables migrations. See [migration](/docs/migration).
