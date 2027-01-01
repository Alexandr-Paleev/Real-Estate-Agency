import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { INPUT, LABEL } from './property-dialog';
import { getToken } from './session';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const LONGEST_SIDE = 1600;

/**
 * A small JPEG of the picture. A camera's file is too big for a page and for
 * the API, and may hold the place where it was taken: a canvas drops that.
 */
async function toSmallJpeg(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error(`Cannot read ${file.name}. Choose a JPEG, PNG or WebP.`);
  });
  const scale = Math.min(
    1,
    LONGEST_SIDE / Math.max(picture.width, picture.height),
  );
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot make the photo smaller');
  // A JPEG has no transparency: it would turn black.
  context.fillStyle = 'white';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Failed to make a JPEG')),
      'image/jpeg',
      0.8,
    ),
  );
}

/** The API deletes only those of them that no property has. */
function deleteUnused(urls: string[]) {
  if (!urls.length) return;
  fetch(`${API_URL}/api/photos`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({ urls }),
    keepalive: true, // the page can be closed right after the form
  }).catch(() => undefined); // nothing the admin could do about it
}

interface PhotoUploadProps {
  label: string;
  multiple?: boolean;
  /** Called for each photo as soon as it has an address. */
  onUploaded: (url: string) => void;
}

export function PhotoUpload(props: PhotoUploadProps) {
  const uploaded = useRef<string[]>([]);
  const isClosed = useRef(false);
  useEffect(() => {
    isClosed.current = false; // StrictMode runs this twice
    return () => {
      isClosed.current = true;
      // Saved or not: the form can lose a photo in both.
      deleteUnused(uploaded.current);
    };
  }, []);

  const mutation = useMutation({
    mutationKey: ['photo'], // The dialog's button waits for it.
    mutationFn: async (files: File[]) => {
      for (const file of files) {
        const res = await fetch(`${API_URL}/api/photos`, {
          method: 'POST',
          headers: {
            'Content-Type': 'image/jpeg',
            Authorization: `Bearer ${getToken()}`,
          },
          body: await toSmallJpeg(file),
          // Without an answer the dialog's button must not wait for ever.
          signal: AbortSignal.timeout(60_000),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.message);
        if (isClosed.current) return deleteUnused([body.url]);
        uploaded.current.push(body.url);
        props.onUploaded(body.url);
      }
    },
  });

  return (
    <label className={LABEL}>
      {props.label}
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={props.multiple}
        disabled={mutation.isPending}
        onChange={(event) => {
          mutation.mutate(Array.from(event.target.files ?? []));
          event.target.value = ''; // the same file can be chosen again
        }}
        className={INPUT}
      />
      {mutation.isPending && (
        <span role="status" className="text-xs font-normal">
          Uploading...
        </span>
      )}
      {mutation.error && (
        <span role="alert" className="text-red-600 text-xs font-normal">
          {mutation.error.message}
        </span>
      )}
    </label>
  );
}
