import { File, Paths } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';

import type { ReportDocument } from '@/lib/document';
import { toDocx } from '@/lib/document-docx';
import { toHtml } from '@/lib/document-html';

const mimeTypes = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export type FileFormat = keyof typeof mimeTypes;

/** A4 in points. The phone would use the American paper size. */
const A4 = { width: 595, height: 842 };

/**
 * Makes a file from the document. `name` has no extension.
 * The file is in the cache, so the phone can delete it later when it needs the space.
 */
export async function makeFile(document: ReportDocument, name: string, format: FileFormat) {
  const file = new File(Paths.cache, `${name}.${format}`);
  file.create({ overwrite: true });

  if (format === 'pdf') {
    // The phone gives its PDF a random name, so the content goes to a file with a good one.
    const { base64 } = await printToFileAsync({ html: toHtml(document), base64: true, ...A4 });
    if (!base64) {
      throw new Error('The PDF is empty.');
    }
    await file.write(base64, { encoding: 'base64' });
  } else {
    await file.write(toDocx(document));
  }

  return file;
}

/** Opens the share menu of the phone, and waits until the user is done with it. */
export function openShareMenu(file: File, format: FileFormat) {
  return shareAsync(file.uri, { mimeType: mimeTypes[format], dialogTitle: file.name });
}
