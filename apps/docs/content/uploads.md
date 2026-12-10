# Image and file uploads

Uploads are handled by a framework-independent adapter.

```ts
interface UploadAdapter {
  upload(file: File, ctx: { signal: AbortSignal }): Promise<{
    url: string;
    alt?: string;
    width?: number;
    name?: string;
    size?: number;
    mimeType?: string;
  }>;
  accepts?(file: File): boolean;
}
```

Pass it to the editor:

```ts
createEditor({ element, upload: myAdapter });
```

The same adapter powers toolbar uploads, drag-and-drop, clipboard paste and file attachments.

## S3 presigned URL example

```ts
const s3Adapter: UploadAdapter = {
  async upload(file, { signal }) {
    const { url, fields } = await fetch('/api/s3/presign', {
      method: 'POST',
      body: JSON.stringify({ name: file.name, type: file.type }),
    }).then((r) => r.json());

    const form = new FormData();
    Object.entries(fields).forEach(([key, value]) => form.append(key, value as string));
    form.append('file', file);

    await fetch(url, { method: 'POST', body: form, signal });
    return { url: `${url}/${fields.key}`, name: file.name, size: file.size, mimeType: file.type };
  },
};
```

## Cloudinary / Supabase / Firebase

Use the same contract. For Cloudinary, POST the file to your unsigned upload preset and return `secure_url`. For Supabase Storage, call `storage.from(bucket).upload(path, file)` and return the public URL. For Firebase, use `uploadBytes` + `getDownloadURL`.

## Progress and errors

`uploadWithProgress(url, file, { onProgress, headers, parseResponse })` is exported for XHR-based endpoints. Errors are reported through `onUploadError` and the `uploadError` event.

## Demo adapter

`createDataUrlUploadAdapter()` encodes files as data URLs. It is convenient for demos and tests but should not be used for production documents.

## Image features

Images support upload, paste, drag-and-drop, URL insertion, resizing, captions, alt text and left/center/right/full alignment.

## Image galleries

The gallery block in `@unieditor/extensions` reuses the same adapter automatically. Pass `upload` to `createEditor()` (or the framework component) and editors can select multiple files or drag images onto the gallery; each upload adds an image to the shared document. The upload adapter is read from `editor.storage.uploadHandler.adapter`, and can be overridden per gallery with `ImageGallery.configure({ upload: myAdapter })`.

Gallery uploads support per-file progress/status, partial-failure reporting, alt text derived from filenames, individual image removal and grid/carousel layouts.
