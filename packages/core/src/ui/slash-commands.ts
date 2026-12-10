import type { SlashCommandItem } from '../types';

export const SLASH_CATEGORIES = ['Basic', 'Lists', 'Media', 'Advanced'] as const;

export function createDefaultSlashCommands(): SlashCommandItem[] {
  return [
    {
      id: 'paragraph',
      title: 'Text',
      description: 'Plain paragraph text',
      category: 'Basic',
      icon: 'text',
      keywords: ['paragraph', 'plain', 'p'],
      block: 'paragraph',
      run: ({ run }) => run((chain) => chain.setParagraph()),
    },
    ...([1, 2, 3, 4] as const).map((level) => ({
      id: `heading-${level}`,
      title: `Heading ${level}`,
      description: `Section heading, level ${level}`,
      category: 'Basic',
      icon: 'heading',
      keywords: ['heading', 'title', 'h' + level],
      block: 'heading',
      run: ({ run }: { run: (fn: (chain: ReturnType<import('@tiptap/core').Editor['chain']>) => unknown) => void }) =>
        run((chain) => chain.setHeading({ level })),
    })),
    {
      id: 'bulletList',
      title: 'Bulleted list',
      description: 'Create a simple bulleted list',
      category: 'Lists',
      icon: 'bulletList',
      keywords: ['bullet', 'unordered', 'ul', 'list'],
      block: 'bulletList',
      run: ({ run }) => run((chain) => chain.toggleBulletList()),
    },
    {
      id: 'orderedList',
      title: 'Numbered list',
      description: 'Create a list with numbering',
      category: 'Lists',
      icon: 'orderedList',
      keywords: ['ordered', 'numbered', 'ol', 'list'],
      block: 'orderedList',
      run: ({ run }) => run((chain) => chain.toggleOrderedList()),
    },
    {
      id: 'taskList',
      title: 'To-do list',
      description: 'Track tasks with a checklist',
      category: 'Lists',
      icon: 'task',
      keywords: ['todo', 'task', 'check', 'checkbox'],
      block: 'taskList',
      run: ({ run }) => run((chain) => chain.toggleTaskList()),
    },
    {
      id: 'blockquote',
      title: 'Quote',
      description: 'Capture a quotation',
      category: 'Basic',
      icon: 'quote',
      keywords: ['quote', 'blockquote', 'citation'],
      block: 'blockquote',
      run: ({ run }) => run((chain) => chain.toggleBlockquote()),
    },
    {
      id: 'codeBlock',
      title: 'Code block',
      description: 'Syntax-highlighted code',
      category: 'Basic',
      icon: 'codeBlock',
      keywords: ['code', 'pre', 'snippet'],
      block: 'codeBlock',
      run: ({ run }) => run((chain) => chain.setCodeBlock()),
    },
    {
      id: 'divider',
      title: 'Divider',
      description: 'Visually separate sections',
      category: 'Basic',
      icon: 'divider',
      keywords: ['divider', 'hr', 'rule', 'separator'],
      block: 'horizontalRule',
      run: ({ run }) => run((chain) => chain.setHorizontalRule()),
    },
    {
      id: 'table',
      title: 'Table',
      description: 'Insert a 3×3 table',
      category: 'Advanced',
      icon: 'table',
      keywords: ['table', 'grid', 'rows', 'columns'],
      block: 'table',
      run: ({ run }) => run((chain) => chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true })),
    },
    {
      id: 'callout',
      title: 'Callout',
      description: 'Highlight important information',
      category: 'Basic',
      icon: 'callout',
      keywords: ['callout', 'note', 'warning', 'info'],
      block: 'callout',
      run: ({ run }) => run((chain) => chain.setCallout('info')),
    },
    {
      id: 'toggle',
      title: 'Toggle',
      description: 'Collapsible content section',
      category: 'Basic',
      icon: 'toggle',
      keywords: ['toggle', 'collapse', 'details'],
      block: 'toggleBlock',
      run: ({ run }) => run((chain) => chain.setToggleBlock('Toggle')),
    },
    {
      id: 'image',
      title: 'Image',
      description: 'Upload or embed an image',
      category: 'Media',
      icon: 'image',
      keywords: ['image', 'picture', 'photo', 'upload'],
      block: 'image',
      run: ({ editor }) => {
        editor.element.dispatchEvent(new CustomEvent('ue:request-image', { bubbles: true }));
      },
    },
    {
      id: 'video',
      title: 'Video embed',
      description: 'Embed YouTube or Vimeo',
      category: 'Media',
      icon: 'video',
      keywords: ['video', 'youtube', 'vimeo', 'embed'],
      block: 'youtube',
      run: ({ editor }) => {
        editor.element.dispatchEvent(new CustomEvent('ue:request-video', { bubbles: true }));
      },
    },
    {
      id: 'file',
      title: 'File',
      description: 'Attach a downloadable file',
      category: 'Media',
      icon: 'file',
      keywords: ['file', 'attachment', 'pdf', 'download'],
      run: ({ editor }) => {
        editor.element.dispatchEvent(new CustomEvent('ue:request-file', { bubbles: true }));
      },
    },
    {
      id: 'columns',
      title: 'Columns',
      description: 'Two side-by-side columns',
      category: 'Advanced',
      icon: 'columns',
      keywords: ['columns', 'layout', 'grid'],
      block: 'columns',
      run: ({ run }) =>
        run((chain) =>
          chain.insertContent({
            type: 'columns',
            attrs: { count: 2 },
            content: [
              { type: 'column', content: [{ type: 'paragraph' }] },
              { type: 'column', content: [{ type: 'paragraph' }] },
            ],
          }),
        ),
    },
    {
      id: 'tableOfContents',
      title: 'Table of contents',
      description: 'Auto-generated outline',
      category: 'Advanced',
      icon: 'toc',
      keywords: ['toc', 'contents', 'outline', 'headings'],
      block: 'tableOfContents',
      run: ({ run }) => run((chain) => chain.insertContent({ type: 'tableOfContents' })),
    },
    {
      id: 'mathBlock',
      title: 'Math / LaTeX',
      description: 'Display a mathematical formula',
      category: 'Advanced',
      icon: 'math',
      keywords: ['math', 'latex', 'formula', 'equation'],
      run: ({ run }) => run((chain) => chain.insertContent({ type: 'mathBlock', attrs: { latex: 'E = mc^2' } })),
    },
    {
      id: 'imageGallery',
      title: 'Image gallery',
      description: 'Grid of multiple images',
      category: 'Media',
      icon: 'gallery',
      keywords: ['gallery', 'images', 'grid', 'photos'],
      run: ({ run }) =>
        run((chain) =>
          chain.insertContent({
            type: 'imageGallery',
            attrs: { images: [], layout: 'grid' },
          }),
        ),
    },
  ];
}

/** Filter slash commands by query, honouring enabled/disabled blocks. */
export function filterSlashCommands(
  commands: SlashCommandItem[],
  query: string,
  options: { enabledBlocks?: string[]; disabledBlocks?: string[] } = {},
): SlashCommandItem[] {
  const normalized = query.trim().toLowerCase();
  return commands.filter((command) => {
    if (command.block && options.disabledBlocks?.includes(command.block)) return false;
    if (command.block && options.enabledBlocks?.length && !options.enabledBlocks.includes(command.block)) return false;
    if (!normalized) return true;
    const haystack = [command.title, command.description, command.category, ...(command.keywords ?? [])]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalized);
  });
}
