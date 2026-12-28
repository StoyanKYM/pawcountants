import { File, Paths, type FileWriteOptions } from 'expo-file-system';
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

/** Makes a file in the cache, so the phone can delete it later when it needs the space. */
export async function makeFile(
  name: string,
  content: string | Uint8Array,
  options?: FileWriteOptions
) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(content, options);
  return file;
}

/** Makes a file from a report. `name` has no extension. */
export async function makeReportFile(content: ReportContent, name: string, format: ReportFormat) {
  if (format === 'xlsx') {
    return makeFile(`${name}.xlsx`, toXlsx(content));
  }

  const document = getDocument(content);
  if (format === 'docx') {
    return makeFile(`${name}.docx`, toDocx(document));
  }

  // The phone gives its PDF a random name, so the content goes to a file with a good one.
  const { base64 } = await printToFileAsync({ html: toHtml(document), base64: true, ...A4 });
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
