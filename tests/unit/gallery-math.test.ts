import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEditor } from '@unieditor/core';
import type { RichEditorInstance, UploadAdapter } from '@unieditor/core';
import { advancedExtensions } from '@unieditor/extensions';

let editor: RichEditorInstance | null = null;

afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = '';
});

function mount(options: { upload?: UploadAdapter; content?: string } = {}) {
  const element = document.createElement('div');
  document.body.append(element);
  editor = createEditor({
    element,
    content: options.content ?? '<p>Gallery</p>',
    toolbar: false,
    slashMenu: false,
    bubbleMenu: false,
    blockHandle: false,
    extensions: advancedExtensions(),
    upload: options.upload,
  });
  return editor;
}

async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('image gallery uploads', () => {
  it('uses the editor upload adapter for selected files', async () => {
    const upload = vi.fn(async (file: File) => ({ url: `https://cdn.example.com/${file.name}` }));
    const instance = mount({ upload: { upload } });

    instance.insertContent({ type: 'imageGallery', attrs: { images: [], columns: 3 } });
    await flush();

    const input = instance.element.querySelector<HTMLInputElement>('.ue-gallery-file-input');
    expect(input).toBeTruthy();

    const file = new File(['binary'], 'photo.png', { type: 'image/png' });
    Object.defineProperty(input!, 'files', { value: [file], configurable: true });
    input!.dispatchEvent(new Event('change'));
    await flush();

    expect(upload).toHaveBeenCalledTimes(1);
    const gallery = instance.getContent().content.find((node) => node.type === 'imageGallery');
    expect(gallery?.attrs?.images).toEqual([{ src: 'https://cdn.example.com/photo.png', alt: 'photo', caption: '' }]);
    expect(instance.element.querySelector('.ue-gallery-item img')?.getAttribute('src')).toBe(
      'https://cdn.example.com/photo.png',
    );
    expect(instance.element.querySelector('.ue-gallery-status')?.textContent).toContain('1 image added');
  });

  it('reports a clear message when no upload adapter exists', async () => {
    const instance = mount();
    instance.insertContent({ type: 'imageGallery', attrs: { images: [] } });
    await flush();

    const input = instance.element.querySelector<HTMLInputElement>('.ue-gallery-file-input')!;
    Object.defineProperty(input, 'files', {
      value: [new File(['x'], 'photo.png', { type: 'image/png' })],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await flush();

    expect(instance.element.querySelector('.ue-gallery-status')?.textContent).toContain('not configured');
  });
});

describe('math blocks', () => {
  it('renders LaTeX with KaTeX in the editor', async () => {
    const instance = mount();
    instance.insertContent({ type: 'mathBlock', attrs: { latex: 'E = mc^2' } });
    await flush();

    const math = instance.element.querySelector('.ue-math-block');
    expect(math).toBeTruthy();
    expect(math?.querySelector('.katex')).toBeTruthy();
    expect(math?.querySelector('.katex-display')).toBeTruthy();
    expect(math?.querySelector('.ue-math-source')?.textContent).toBe('E = mc^2');
  });
});
