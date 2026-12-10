import { marked } from 'marked';
import type { JSONContent, RichDocument } from '../types';
import { normalizeJSON } from '../schema/document';

const escapeText = (text: string): string => text.replace(/([\\`*_[\]<>#+.!|~-])/g, '\\$1');

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const escapeAttr = (value: string): string => escapeHtml(value).replace(/'/g, '&#39;');

function compareMark(mark: { type: string }): number {
  const order = ['link', 'bold', 'italic', 'strike', 'underline', 'highlight', 'code', 'subscript', 'superscript', 'textStyle'];
  return order.indexOf(mark.type);
}

function renderMarks(text: string, marks: JSONContent['marks'] = []): string {
  return [...marks].sort((a, b) => compareMark(a) - compareMark(b)).reduce((output, mark) => {
    const attrs = (mark.attrs ?? {}) as Record<string, unknown>;
    switch (mark.type) {
      case 'bold':
        return `**${output}**`;
      case 'italic':
        return `*${output}*`;
      case 'strike':
        return `~~${output}~~`;
      case 'underline':
        return `<u>${output}</u>`;
      case 'code':
        return `\`${output}\``;
      case 'highlight':
        return attrs.color ? `<mark style="background-color:${escapeAttr(String(attrs.color))}">${output}</mark>` : `==${output}==`;
      case 'link':
        return `[${output}](${escapeAttr(String(attrs.href ?? ''))})`;
      case 'subscript':
        return `<sub>${output}</sub>`;
      case 'superscript':
        return `<sup>${output}</sup>`;
      case 'textStyle': {
        const styles: string[] = [];
        if (attrs.color) styles.push(`color:${String(attrs.color)}`);
        if (attrs.fontSize) styles.push(`font-size:${String(attrs.fontSize)}`);
        if (!styles.length) return output;
        return `<span style="${escapeAttr(styles.join(';'))}">${output}</span>`;
      }
      default:
        return output;
    }
  }, text);
}

function renderInline(nodes: JSONContent[] = []): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return renderMarks(escapeText(node.text ?? ''), node.marks);
      if (node.type === 'hardBreak') return '  \n';
      if (node.type === 'image') {
        const attrs = node.attrs ?? {};
        return `![${String(attrs.alt ?? '')}](${String(attrs.src ?? '')})`;
      }
      if (node.type === 'mention' || node.type === 'emoji') {
        return String(node.attrs?.label ?? node.attrs?.name ?? '');
      }
      if (node.content) {
        if (node.type === 'inlineCode') return `\`${node.content.map((c) => c.text ?? '').join('')}\``;
        return renderInline(node.content);
      }
      return '';
    })
    .join('');
}

function indentBlock(text: string, prefix: string): string {
  return text
    .split('\n')
    .map((line) => (line ? prefix + line : prefix.trimEnd()))
    .join('\n');
}

function renderList(node: JSONContent, depth: number, ordered: boolean): string {
  const items = (node.content ?? []).filter((child) => child.type === 'listItem' || child.type === 'taskItem');
  return items
    .map((item, index) => {
      const checked = item.type === 'taskItem' && Boolean(item.attrs?.checked);
      const marker = item.type === 'taskItem' ? `- [${checked ? 'x' : ' '}]` : ordered ? `${index + 1}.` : '-';
      const children = item.content ?? [];
      const first = children[0];
      const rest = children.slice(1);
      const firstText =
        first && (first.type === 'paragraph' || first.type === 'heading')
          ? renderInline(first.content)
          : first
            ? renderNode(first, depth + 1).trim()
            : '';
      const blocks = rest.map((child) => indentBlock(renderNode(child, depth + 1), '  '.repeat(depth + 1))).join('\n\n');
      const nestedItems = (first?.content ?? []).filter((c) => c.type === 'bulletList' || c.type === 'orderedList' || c.type === 'taskList');
      const nested = nestedItems.map((child) => renderNode(child, depth + 1)).join('\n');
      return `${'  '.repeat(depth)}${marker} ${firstText}${nested ? `\n${nested}` : ''}${blocks ? `\n\n${blocks}` : ''}`;
    })
    .join('\n');
}

function renderTable(node: JSONContent): string {
  const rows = (node.content ?? []).map((row) =>
    (row.content ?? []).map((cell) => renderInline(cell.content?.[0]?.content ?? cell.content ?? []).replace(/\n/g, '<br>')),
  );
  if (!rows.length) return '';
  const width = Math.max(...rows.map((row) => row.length));
  const pad = (row: string[]) => [...row, ...Array.from({ length: width - row.length }, () => '')];
  const header = pad(rows[0] ?? []);
  const separator = header.map(() => '---');
  const body = rows.slice(1).map(pad);
  return [header, separator, ...body].map((row) => `| ${row.join(' | ')} |`).join('\n');
}

function renderNode(node: JSONContent, depth = 0): string {
  const attrs = (node.attrs ?? {}) as Record<string, unknown>;
  switch (node.type) {
    case 'doc':
      return (node.content ?? []).map((child) => renderNode(child, depth)).filter(Boolean).join('\n\n');
    case 'paragraph':
      return renderInline(node.content);
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(attrs.level) || 1));
      return `${'#'.repeat(level)} ${renderInline(node.content)}`;
    }
    case 'bulletList':
      return renderList(node, depth, false);
    case 'orderedList':
      return renderList(node, depth, true);
    case 'taskList':
      return renderList(node, depth, false);
    case 'blockquote':
      return indentBlock((node.content ?? []).map((child) => renderNode(child, depth)).join('\n\n'), '> ');
    case 'codeBlock': {
      const language = String(attrs.language ?? '');
      const code = (node.content ?? []).map((child) => child.text ?? '').join('');
      return `\`\`\`${language}\n${code}\n\`\`\``;
    }
    case 'horizontalRule':
      return '---';
    case 'image':
      return `![${String(attrs.alt ?? '')}](${String(attrs.src ?? '')})${attrs.caption ? `\n*${String(attrs.caption)}*` : ''}`;
    case 'callout': {
      const label = String(attrs.type ?? 'info').toUpperCase();
      const body = (node.content ?? []).map((child) => renderNode(child, depth)).join('\n\n');
      return `> [!${label}]\n${indentBlock(body, '> ')}`;
    }
    case 'toggleBlock': {
      const body = (node.content ?? []).map((child) => renderNode(child, depth)).join('\n\n');
      return `<details>\n<summary>${escapeHtml(String(attrs.title ?? 'Toggle'))}</summary>\n\n${body}\n\n</details>`;
    }
    case 'table':
      return renderTable(node);
    case 'tableRow':
    case 'tableCell':
    case 'tableHeader':
      return (node.content ?? []).map((child) => renderNode(child, depth)).join('\n');
    case 'youtube':
    case 'vimeo':
    case 'video':
    case 'audio':
    case 'fileAttachment':
    case 'pdf':
    case 'bookmark':
    case 'button': {
      const url = String(attrs.src ?? attrs.url ?? attrs.href ?? '');
      const label = String(attrs.title ?? attrs.name ?? attrs.label ?? url);
      return `[${escapeText(label)}](${url})`;
    }
    case 'mathBlock':
      return `$$\n${String(attrs.latex ?? '')}\n$$`;
    case 'htmlEmbed':
      return `\n${String(attrs.html ?? '')}\n`;
    case 'imageGallery': {
      const images = (attrs.images as { src?: string; alt?: string }[] | undefined) ?? [];
      return images.map((image) => `![${image.alt ?? ''}](${image.src ?? ''})`).join('\n');
    }
    default:
      if (node.content) return node.content.map((child) => renderNode(child, depth)).join('\n\n');
      return node.text ? escapeText(node.text) : '';
  }
}

/** Serialize a versioned document or TipTap JSON node tree to Markdown. */
export function documentToMarkdown(content: JSONContent | RichDocument): string {
  const doc = normalizeJSON(content as JSONContent);
  return renderNode(doc, 0).replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

/** Convert Markdown to HTML using marked (core setContent consumes the HTML). */
export function markdownToHTML(markdown: string): string {
  return marked.parse(markdown, { async: false, gfm: true, breaks: false }) as string;
}

/** Convert Markdown to HTML with a minimal, dependency-free plain-text fallback. */
export function markdownToText(markdown: string): string {
  return markdown
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~`>]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/!\[[^\]]*]\([^)]+\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
