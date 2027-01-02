import { Directory, File, Paths, type FileWriteOptions } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';

import { getDocument, type ReportContent } from '@/lib/document';
import { toDocx } from '@/lib/document-docx';
import { toHtml } from '@/lib/document-html';
import { toXlsx } from '@/lib/document-xlsx';

const mimeTypes = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  json: 'application/json',
};

type FileFormat = keyof typeof mimeTypes;
/** The kinds of file that a report can become. */
export type ReportFormat = 'pdf' | 'docx' | 'xlsx';

/** A4 in points. The phone would use the American paper size. */
const A4 = { width: 595, height: 842 };

/** Every file that the app makes starts with this. */
const PREFIX = 'Pawcountants-';
/** The app that got a file may still be reading it, for example to upload it. */
const KEPT_FOR = 24 * 60 * 60 * 1000;

/** Deletes a file or a folder. One that stays is not worth stopping the app. */
export function tryToDelete(item: File | Directory) {
  try {
    item.delete();
  } catch {
    // The phone clears the cache too, when it needs the space.
  }
}

/** Folders of the packages that make PDFs, take pictures and cut them. */
const LEFT = ['Print', 'Camera', 'ImageManipulator'];

/**
 * Deletes the reports and backups of earlier days, and pictures of receipts. They hold expenses,
 * so they should not stay.
 */
export function deleteOldFiles() {
  try {
    for (const item of Paths.cache.list()) {
      const isOurs = item instanceof File && item.name.startsWith(PREFIX);
      const isOld = isOurs && Date.now() - (item.modificationTime ?? 0) > KEPT_FOR;
      // Left there when the app was closed while it was making a PDF, or reading a picture.
      const isLeft = item instanceof Directory && LEFT.includes(item.name);
      if (isOld || isLeft) {
        tryToDelete(item);
      }
    }
  } catch {
    // Next time.
  }
}

/** Makes a file in the cache. `name` has no prefix. See deleteOldFiles. */
export async function makeFile(
  name: string,
  content: string | Uint8Array,
  options?: FileWriteOptions
) {
  const file = new File(Paths.cache, PREFIX + name);
  file.create({ overwrite: true });
  await file.write(content, options);
  return file;
}

/** Makes a file from a report. */
export async function makeReportFile(content: ReportContent, format: ReportFormat) {
  const name = content.period;
  if (format === 'xlsx') {
    return makeFile(`${name}.xlsx`, toXlsx(content));
  }

  const document = getDocument(content);
  if (format === 'docx') {
    return makeFile(`${name}.docx`, toDocx(document));
  }

  // The phone gives its PDF a random name, so the content goes to a file with a good one.
  const { uri, base64 } = await printToFileAsync({ html: toHtml(document), base64: true, ...A4 });
  tryToDelete(new File(uri));
  if (!base64) {
    throw new Error('The PDF is empty.');
  }
  return makeFile(`${name}.pdf`, base64, { encoding: 'base64' });
}

/** Opens the share menu of the phone, and waits until the user is done with it. */
export function openShareMenu(file: File, format: FileFormat) {
  return shareAsync(file.uri, { mimeType: mimeTypes[format], dialogTitle: file.name });
}

/** Far more than any backup. Reading a long video as text would crash the app. */
const MAX_BYTES = 50 * 1024 * 1024;

/**
 * Lets the user choose a file and gives its text. Null means that the user chose nothing.
 * It shows every kind of file, because some apps forget that a backup is JSON.
 */
export async function pickTextFile() {
  const { result: file } = await File.pickFileAsync();
  if (!file) {
    return null;
  }
  return file.size > MAX_BYTES ? '' : file.text();
}
