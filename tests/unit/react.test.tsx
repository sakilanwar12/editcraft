import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { RichEditor, type RichEditorRef } from '@unieditor/react';
import type { RichEditorInstance } from '@unieditor/core';
import { createRef } from 'react';

let root: Root | null = null;

afterEach(() => {
  if (root) act(() => root!.unmount());
  root = null;
  document.body.innerHTML = '';
});

async function flush() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe('@unieditor/react', () => {
  it('mounts, formats and unmounts without leaking the editor', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    const ref = createRef<RichEditorRef>();
    let instance: RichEditorInstance | null = null;

    await act(async () => {
      root!.render(
        <RichEditor
          ref={ref}
          defaultValue="<p>Hello</p>"
          toolbar={false}
          slashMenu={false}
          bubbleMenu={false}
          blockHandle={false}
          onReady={(readyInstance) => {
            instance = readyInstance;
          }}
        />,
      );
    });
    await flush();

    expect(container.querySelector('.ue-content')).toBeTruthy();
    expect(ref.current?.getHTML()).toContain('Hello');
    expect(instance).not.toBeNull();

    await act(async () => {
      instance!.setContent('<h2>Updated</h2>');
    });
    await flush();
    expect(ref.current?.getJSON()?.content[0]?.type).toBe('heading');

    await act(async () => {
      ref.current?.insertText('!');
    });
    await flush();
    expect(ref.current?.getText()).toContain('Updated!');

    act(() => root!.unmount());
    root = null;
    expect(container.querySelector('.ue-root')).toBeNull();
  });

  it('supports controlled values without resetting on every render', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    const value = { type: 'doc' as const, version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Controlled' }] }] };
    const ref = createRef<RichEditorRef>();

    await act(async () => {
      root!.render(<RichEditor ref={ref} value={value} toolbar={false} slashMenu={false} bubbleMenu={false} blockHandle={false} />);
    });
    await flush();
    expect(ref.current?.getContent()?.content[0]).toMatchObject({ type: 'paragraph' });

    await act(async () => {
      root!.render(<RichEditor ref={ref} value={value} toolbar={false} slashMenu={false} bubbleMenu={false} blockHandle={false} />);
    });
    await flush();
    expect(ref.current?.getText()).toBe('Controlled');
  });
});
