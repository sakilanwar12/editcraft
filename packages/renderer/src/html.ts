import katex from 'katex';
import { migrateDocument } from '@unieditor/core';
import type { JSONContent, RichDocument } from '@unieditor/core';

export interface RenderOptions {
  theme?: 'light' | 'dark';
  className?: string;
  primaryColor?: string;
  /** Wrap output in the editor shell markup (default true). */
  standalone?: boolean;
}

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

function safeUrl(value: unknown, fallback = '#'): string {
  const url = String(value ?? '').trim();
  if (!url) return fallback;
  if (/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/|data:image\/)/i.test(url)) return escapeHtml(url);
  return fallback;
}

function renderMarks(text: string, marks: JSONContent['marks'] = []): string {
  return marks.reduce((output, mark) => {
    const attrs = (mark.attrs ?? {}) as Record<string, unknown>;
    switch (mark.type) {
      case 'bold':
        return `<strong>${output}</strong>`;
      case 'italic':
        return `<em>${output}</em>`;
      case 'underline':
        return `<u>${output}</u>`;
      case 'strike':
        return `<s>${output}</s>`;
      case 'code':
        return `<code>${output}</code>`;
      case 'link':
        return `<a href="${safeUrl(attrs.href)}" rel="noopener noreferrer nofollow" target="_blank">${output}</a>`;
      case 'highlight':
        return `<mark${attrs.color ? ` style="background-color:${escapeHtml(attrs.color)}"` : ''}>${output}</mark>`;
      case 'subscript':
        return `<sub>${output}</sub>`;
      case 'superscript':
        return `<sup>${output}</sup>`;
      case 'textStyle': {
        const styles: string[] = [];
        if (attrs.color) styles.push(`color:${escapeHtml(attrs.color)}`);
        if (attrs.fontSize) styles.push(`font-size:${escapeHtml(attrs.fontSize)}`);
        return styles.length ? `<span style="${styles.join(';')}">${output}</span>` : output;
      }
      default:
        return output;
    }
  }, text);
}

function renderInline(nodes: JSONContent[] = []): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return renderMarks(escapeHtml(node.text), node.marks);
      if (node.type === 'hardBreak') return '<br>';
      if (node.type === 'image') return renderImage(node) ;
      if (node.content) return renderInline(node.content);
      return '';
    })
    .join('');
}

function styleWidth(width: unknown): number {
  const number = Number(width);
  return Number.isFinite(number) && number > 0 && number <= 100 ? number : 100;
}

function renderImage(node: JSONContent): string {
  const attrs = (node.attrs ?? {}) as Record<string, unknown>;
  const caption = attrs.caption ? `<figcaption>${escapeHtml(attrs.caption)}</figcaption>` : '';
  return `<figure class="ue-image" data-type="image" data-align="${escapeHtml(attrs.align ?? 'center')}" data-width="${styleWidth(attrs.width)}" style="width:${styleWidth(attrs.width)}%"><img class="ue-image-el" src="${safeUrl(attrs.src, '')}" alt="${escapeHtml(attrs.alt)}" loading="lazy">${caption}</figure>`;
}

function renderList(node: JSONContent, ordered: boolean, task: boolean): string {
  const items = (node.content ?? [])
    .map((item) => {
      const checked = Boolean(item.attrs?.checked);
      const children = item.content ?? [];
      const first = children[0];
      const firstHtml = first ? renderNode(first) : '';
      const rest = children.slice(1).map((child) => renderNode(child)).join('');
      const inner = `<div>${firstHtml}${rest}</div>`;
      if (task) {
        return `<li data-checked="${checked}"><label><input type="checkbox" ${checked ? 'checked' : ''} disabled></label>${inner}</li>`;
      }
      return `<li>${firstHtml}${rest}</li>`;
    })
    .join('');
  if (task) return `<ul data-type="taskList">${items}</ul>`;
  return ordered ? `<ol>${items}</ol>` : `<ul>${items}</ul>`;
}

function renderTable(node: JSONContent): string {
  const rows = (node.content ?? [])
    .map((row) => {
      const cells = (row.content ?? [])
        .map((cell) => {
          const tag = cell.type === 'tableHeader' ? 'th' : 'td';
          const attrs = (cell.attrs ?? {}) as Record<string, unknown>;
          const styles: string[] = [];
          if (attrs.textAlign) styles.push(`text-align:${escapeHtml(attrs.textAlign)}`);
          if (attrs.backgroundColor) styles.push(`background-color:${escapeHtml(attrs.backgroundColor)}`);
          const content = (cell.content ?? []).map((child) => renderNode(child)).join('');
          return `<${tag}${styles.length ? ` style="${styles.join(';')}"` : ''}>${content}</${tag}>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  return `<div class="tableWrapper"><table class="ue-table"><tbody>${rows}</tbody></table></div>`;
}

function renderToc(node: JSONContent, doc: JSONContent): string {
  const attrs = (node.attrs ?? {}) as Record<string, unknown>;
  const maxLevel = Number(attrs.maxLevel ?? 3);
  const headings = (doc.content ?? []).filter((child): child is JSONContent => child.type === 'heading');
  const items = headings
    .filter((heading) => Number(heading.attrs?.level ?? 1) <= maxLevel)
    .map((heading) => {
      const level = Number(heading.attrs?.level ?? 1);
      const text = (heading.content ?? []).map((child) => child.text ?? '').join('');
      return `<li style="margin-left:${(level - 1) * 14}px"><a href="#${escapeHtml(anchors.get(heading) ?? '')}">${escapeHtml(text || 'Untitled heading')}</a></li>`;
    })
    .join('');
  return `<nav class="ue-toc" data-toc aria-label="Table of contents"><div class="ue-toc-title">${escapeHtml(attrs.title ?? 'Table of contents')}</div><ol>${items || '<li>Add headings to build a table of contents.</li>'}</ol></nav>`;
}

const anchors = new WeakMap<JSONContent, string>();

function renderLatex(latex: string): string {
  try {
    return katex.renderToString(latex, {
      displayMode: true,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    return `<code class="ue-math-error">${escapeHtml(latex)}</code>`;
  }
}

function renderGallery(node: JSONContent): string {
  const attrs = (node.attrs ?? {}) as Record<string, unknown>;
  const images = (attrs.images as { src?: string; alt?: string }[] | undefined) ?? [];
  const columns = Number(attrs.columns) || 3;
  const layout = attrs.layout === 'carousel' ? 'carousel' : 'grid';
  const imgs = images
    .map((image) => `<img src="${safeUrl(image.src, '')}" alt="${escapeHtml(image.alt)}" loading="lazy">`)
    .join('');
  const wrapperClass = layout === 'carousel' ? 'ue-gallery-carousel' : 'ue-gallery-grid';
  return `<div class="ue-image-gallery" data-image-gallery data-layout="${layout}" data-columns="${columns}" style="--ue-gallery-cols:${columns}"><div class="${wrapperClass}">${imgs}</div></div>`;
}

function renderNode(node: JSONContent, doc?: JSONContent): string {
  const attrs = (node.attrs ?? {}) as Record<string, unknown>;
  switch (node.type) {
    case 'doc': {
      const rootDoc = node;
      return (node.content ?? []).map((child) => renderNode(child, rootDoc)).join('');
    }
    case 'paragraph':
      return `<p${attrs.dir ? ` dir="${escapeHtml(attrs.dir)}"` : ''}${attrs.textAlign ? ` style="text-align:${escapeHtml(attrs.textAlign)}"` : ''}>${renderInline(node.content)}</p>`;
    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(attrs.level) || 1));
      const id = anchors.get(node) ?? `ue-heading-${Math.abs(hash(renderInline(node.content)))}`;
      anchors.set(node, id);
      return `<h${level} id="${id}"${attrs.textAlign ? ` style="text-align:${escapeHtml(attrs.textAlign)}"` : ''}>${renderInline(node.content)}</h${level}>`;
    }
    case 'hardBreak':
      return '<br>';
    case 'bulletList':
      return renderList(node, false, false);
    case 'orderedList':
      return renderList(node, true, false);
    case 'taskList':
      return renderList(node, false, true);
    case 'listItem':
    case 'taskItem': {
      const inner = (node.content ?? []).map((child) => renderNode(child)).join('');
      return `<li>${inner}</li>`;
    }
    case 'blockquote':
      return `<blockquote>${(node.content ?? []).map((child) => renderNode(child, doc)).join('')}</blockquote>`;
    case 'codeBlock': {
      const language = String(attrs.language ?? 'plaintext');
      const title = attrs.title ? `<input class="ue-code-title" value="${escapeHtml(attrs.title)}" readonly aria-label="Code title">` : '<span />';
      const code = (node.content ?? []).map((child) => escapeHtml(child.text)).join('');
      return `<div class="ue-code-block" data-line-numbers="${attrs.lineNumbers !== false}"><div class="ue-code-header">${title}<span class="ue-code-language">${escapeHtml(language)}</span></div><div class="ue-code-body"><pre><code class="hljs language-${escapeHtml(language)}">${code}</code></pre></div></div>`;
    }
    case 'horizontalRule':
      return '<hr>';
    case 'image':
      return renderImage(node);
    case 'callout': {
      const type = String(attrs.type ?? 'info');
      const icons: Record<string, string> = { info: 'ℹ', tip: '💡', warning: '⚠', success: '✓', danger: '✕' };
      return `<aside class="ue-callout" data-callout-type="${escapeHtml(type)}"><span class="ue-callout-icon">${icons[type] ?? icons.info}</span><div class="ue-callout-content">${(node.content ?? []).map((child) => renderNode(child, doc)).join('')}</div></aside>`;
    }
    case 'toggleBlock': {
      const open = attrs.open !== false;
      return `<div class="ue-toggle" data-type="toggle" data-open="${open}"><div class="ue-toggle-header"><span class="ue-toggle-chevron">▸</span><span class="ue-toggle-title">${escapeHtml(attrs.title ?? 'Toggle')}</span></div><div class="ue-toggle-content">${(node.content ?? []).map((child) => renderNode(child, doc)).join('')}</div></div>`;
    }
    case 'table':
      return renderTable(node);
    case 'youtube': {
      return `<div class="ue-embed ue-embed-youtube" data-provider="youtube"><iframe src="${safeUrl(attrs.src, '')}" title="YouTube video" loading="lazy" allowfullscreen></iframe></div>`;
    }
    case 'vimeo':
      return `<div class="ue-embed ue-embed-vimeo" data-provider="vimeo"><iframe src="${safeUrl(attrs.src, '')}" title="Vimeo video" loading="lazy" allowfullscreen></iframe></div>`;
    case 'audio':
      return `<div class="ue-audio-node" data-audio><audio controls preload="metadata" src="${safeUrl(attrs.src, '')}"></audio></div>`;
    case 'video':
      return `<div class="ue-video-node" data-video><video controls preload="metadata" src="${safeUrl(attrs.src, '')}"${attrs.poster ? ` poster="${safeUrl(attrs.poster, '')}"` : ''}></video></div>`;
    case 'pdf':
      return `<div class="ue-pdf-node" data-pdf><object data="${safeUrl(attrs.src, '')}" type="application/pdf" style="width:100%;height:${Number(attrs.height) || 520}px"><a href="${safeUrl(attrs.src, '')}">${escapeHtml(attrs.title ?? 'Download PDF')}</a></object></div>`;
    case 'fileAttachment': {
      const name = String(attrs.name ?? 'Attachment');
      const extension = name.includes('.') ? name.split('.').pop()!.slice(0, 4).toUpperCase() : 'FILE';
      const size = Number(attrs.size ?? 0);
      const human = size ? `${(size / 1024).toFixed(1)} KB` : '';
      return `<a class="ue-file-attachment" data-file-attachment href="${safeUrl(attrs.url)}" download="${escapeHtml(name)}" rel="noopener noreferrer"><span class="ue-file-icon">${escapeHtml(extension)}</span><span class="ue-file-meta"><span class="ue-file-name">${escapeHtml(name)}</span><span class="ue-file-size">${escapeHtml(human)}</span></span></a>`;
    }
    case 'bookmark': {
      let host = String(attrs.url ?? '');
      try {
        host = new URL(host).hostname;
      } catch {
        /* keep */
      }
      return `<a class="ue-bookmark" data-bookmark href="${safeUrl(attrs.url)}" target="_blank" rel="noopener noreferrer"><span class="ue-bookmark-title">${escapeHtml(attrs.title ?? host)}</span><span class="ue-bookmark-url">${escapeHtml(attrs.description ?? host)}</span></a>`;
    }
    case 'buttonBlock':
      return `<div class="ue-button-wrap" style="text-align:${escapeHtml(attrs.align ?? 'left')}"><a class="ue-button-block" data-button data-style="${escapeHtml(attrs.style ?? 'primary')}" href="${safeUrl(attrs.href)}">${escapeHtml(attrs.label ?? 'Click here')}</a></div>`;
    case 'mathBlock':
      return `<div class="ue-math-block" data-math data-latex="${escapeHtml(attrs.latex)}" role="math" aria-label="${escapeHtml(attrs.latex)}"><div class="ue-math-rendered">${renderLatex(String(attrs.latex ?? ''))}</div><code class="ue-math-source">${escapeHtml(attrs.latex)}</code></div>`;
    case 'tableOfContents':
      return renderToc(node, doc ?? node);
    case 'imageGallery':
      return renderGallery(node);
    case 'columns':
      return `<div class="ue-columns" data-columns>${(node.content ?? []).map((child) => renderNode(child, doc)).join('')}</div>`;
    case 'column':
      return `<div class="ue-column" data-column>${(node.content ?? []).map((child) => renderNode(child, doc)).join('')}</div>`;
    case 'htmlEmbed':
      return `<div class="ue-html-embed" data-html-embed><iframe sandbox="allow-scripts allow-popups allow-forms" srcdoc="${escapeHtml(attrs.html)}" title="Embedded content"></iframe></div>`;
    default:
      if (node.content) return node.content.map((child) => renderNode(child, doc)).join('');
      if (node.text) return renderMarks(escapeHtml(node.text), node.marks);
      return '';
  }
}

function hash(value: string): number {
  let result = 0;
  for (let i = 0; i < value.length; i++) {
    result = (result << 5) - result + value.charCodeAt(i);
    result |= 0;
  }
  return result;
}

export function renderToHTML(content: RichDocument | JSONContent, options: RenderOptions = {}): string {
  const doc = migrateDocument(content as RichDocument);
  // Pre-compute stable heading anchors so TOC links resolve in one pass.
  const headings = (doc.content ?? []).filter((child) => child.type === 'heading');
  headings.forEach((heading, index) => {
    anchors.set(heading, `ue-heading-${index + 1}`);
  });
  const body = (doc.content ?? []).map((child) => renderNode(child, doc)).join('');
  const contentHtml = `<div class="ue-content ue-render-content">${body}</div>`;
  if (options.standalone === false) return contentHtml;
  const classNames = ['ue-root', 'ue-render', options.className].filter(Boolean).join(' ');
  return `<div class="${escapeHtml(classNames)}" data-theme="${options.theme ?? 'light'}"${options.primaryColor ? ` style="--ue-primary:${escapeHtml(options.primaryColor)}"` : ''}><div class="ue-editor">${contentHtml}</div></div>`;
}

export function renderToElement(element: HTMLElement, content: RichDocument | JSONContent, options: RenderOptions = {}): void {
  element.innerHTML = renderToHTML(content, options);
}

export function renderToPlainText(content: RichDocument | JSONContent): string {
  const doc = migrateDocument(content as RichDocument);
  const walk = (node: JSONContent): string => {
    if (node.type === 'text') return node.text ?? '';
    if (node.type === 'hardBreak') return '\n';
    if (node.type === 'codeBlock') return (node.content ?? []).map((child) => child.text ?? '').join('');
    const children = (node.content ?? []).map(walk).join('');
    const blockTypes = new Set(['paragraph', 'heading', 'blockquote', 'listItem', 'taskItem', 'callout', 'toggleBlock', 'tableCell', 'tableHeader']);
    return node.type && blockTypes.has(node.type) ? `${children}\n` : children;
  };
  return walk(doc).replace(/\n{3,}/g, '\n\n').trim();
}
