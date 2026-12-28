import { strToU8, zipSync } from 'fflate';

/** What a Word and an Excel file have in common: a zip with XML files that name each other. */
export const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const LINKS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

/** Says which kind of file each part is. `parts` has the path and the kind of every one. */
export const toContentTypes = (parts: [path: string, type: string][]) => `${XML}
<Types xmlns="${PACKAGE}/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
${parts.map(([path, type]) => `<Override PartName="${path}" ContentType="${type}"/>`).join('\n')}
</Types>`;

/** Says which other parts belong to a part. The first one gets the id "rId1", and so on. */
export const toLinks = (links: [type: string, target: string][]) => `${XML}
<Relationships xmlns="${PACKAGE}/relationships">
${links
  .map(
    ([type, target], index) =>
      `<Relationship Id="rId${index + 1}" Type="${LINKS}/${type}" Target="${target}"/>`
  )
  .join('\n')}
</Relationships>`;

/** The bytes of the file. */
export const toOfficeFile = (files: Record<string, string>) =>
  zipSync(
    Object.fromEntries(Object.entries(files).map(([path, content]) => [path, strToU8(content)]))
  );
