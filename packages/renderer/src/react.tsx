import type { CSSProperties, ReactElement } from 'react';
import type { JSONContent, RichDocument } from '@unieditor/core';
import { renderToHTML, type RenderOptions } from './html';

export interface RichContentProps extends RenderOptions {
  content: RichDocument | JSONContent;
  className?: string;
  style?: CSSProperties;
}

/** Read-only renderer for React 18/19. Works in Server Components. */
export function RichContent({ content, className, style, theme = 'light', primaryColor, standalone = false }: RichContentProps): ReactElement {
  return (
    <div
      className={['ue-rich-content', className].filter(Boolean).join(' ')}
      style={style}
      data-theme={theme}
      dangerouslySetInnerHTML={{ __html: renderToHTML(content, { theme, primaryColor, standalone }) }}
    />
  );
}
