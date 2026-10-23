import type { Worker } from 'tesseract.js';

/**
 * Reads the words in a screenshot or photo of a job post (OCR), using Tesseract.js.
 *
 * Privacy (NFR-05 / NFR-07):
 * - The picture is processed inside this browser tab. It is never uploaded.
 * - cacheMethod 'none' means the language data is not saved to IndexedDB, so nothing is stored.
 * - The first scan in a session downloads the reader and English language data (a few MB) from a CDN,
 *   so it needs an internet connection. Later scans in the same session reuse the loaded reader.
 */

export type OcrStage = 'loading' | 'reading';
type ProgressFn = (stage: OcrStage, progress: number) => void;

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

let workerPromise: Promise<Worker> | null = null;
let currentProgress: ProgressFn | null = null;

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import('tesseract.js').then(({ createWorker }) =>
      createWorker('eng', 1, {
        cacheMethod: 'none',
        logger: (m) => {
          if (!currentProgress) return;
          if (m.status === 'recognizing text') currentProgress('reading', m.progress);
          else currentProgress('loading', m.progress);
        },
      }),
    );
    // A failed load (e.g. offline) must not block a later retry.
    workerPromise.catch(() => {
      workerPromise = null;
    });
  }
  return workerPromise;
}

export function isImageFile(file: File | Blob | null | undefined): file is File {
  return !!file && typeof file.type === 'string' && file.type.startsWith('image/');
}

/** Returns the first image found in a paste or drop event's data, if any. */
export function imageFromDataTransfer(data: DataTransfer | null): File | null {
  if (!data) return null;
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind === 'file' && item.type.startsWith('image/')) {
      const f = item.getAsFile();
      if (f) return f;
    }
  }
  const file = Array.from(data.files ?? []).find((f) => f.type.startsWith('image/'));
  return file ?? null;
}

/** Tidies OCR output: trims each line, removes stray symbols-only lines, keeps paragraph breaks. */
export function cleanOcrText(raw: string): string {
  return raw
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .filter((line) => line === '' || /[\p{L}\p{N}@₱]/u.test(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function readTextFromImage(image: Blob, onProgress?: ProgressFn): Promise<string> {
  if (!isImageFile(image)) throw new Error('This file is not a picture. Please use a PNG or JPG screenshot.');
  if (image.size > MAX_IMAGE_BYTES) throw new Error('This picture is too big (over 10 MB). Please use a smaller screenshot.');
  currentProgress = onProgress ?? null;
  try {
    let worker: Worker;
    try {
      onProgress?.('loading', 0);
      worker = await getWorker();
    } catch {
      throw new Error('The picture reader could not load. Please check your internet connection and try again, or paste the words instead.');
    }
    const { data } = await worker.recognize(image);
    return cleanOcrText(data.text ?? '');
  } finally {
    currentProgress = null;
  }
}
