import type { UploadAdapter, UploadContext, UploadResult } from '../types';

export type { UploadAdapter, UploadContext, UploadResult };

/** Demo adapter: encodes files as data URLs. Replace in production. */
export function createDataUrlUploadAdapter(maxBytes = 8 * 1024 * 1024): UploadAdapter {
  return {
    async upload(file: File): Promise<UploadResult> {
      if (file.size > maxBytes) throw new Error(`File exceeds the ${Math.round(maxBytes / 1024 / 1024)}MB limit`);
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error ?? new Error('Unable to read file'));
        reader.readAsDataURL(file);
      });
      return { url, name: file.name, size: file.size, mimeType: file.type };
    },
  };
}

/** Helper for XHR-based adapters that need upload progress. */
export function uploadWithProgress(
  url: string,
  file: File,
  options: {
    fieldName?: string;
    headers?: Record<string, string>;
    signal?: AbortSignal;
    onProgress?: (percent: number) => void;
    parseResponse?: (response: unknown) => UploadResult;
  } = {},
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const form = new FormData();
    form.append(options.fieldName ?? 'file', file);
    xhr.open('POST', url);
    options.signal?.addEventListener('abort', () => xhr.abort());
    Object.entries(options.headers ?? {}).forEach(([key, value]) => xhr.setRequestHeader(key, value));
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.onabort = () => reject(new DOMException('Upload aborted', 'AbortError'));
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(`Upload failed with status ${xhr.status}`));
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(xhr.responseText);
      } catch {
        parsed = { url: xhr.responseText };
      }
      try {
        resolve(options.parseResponse ? options.parseResponse(parsed) : (parsed as UploadResult));
      } catch (error) {
        reject(error);
      }
    };
    xhr.send(form);
  });
}
