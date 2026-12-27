import { strToU8, zipSync } from 'fflate';

import type { DocumentLine, ReportDocument } from '@/lib/document';
import { escapeMarkup, TOTAL_COLOR } from '@/lib/markup';

/** A Word file is a zip with a few XML files. These are the ones that every document needs. */
const HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const WORD = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml';

const contentTypes = `${HEADER}
<Types xmlns="${PACKAGE}/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="${TYPE}.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="${TYPE}.styles+xml"/>
<Override PartName="/word/settings.xml" ContentType="${TYPE}.settings+xml"/>
</Types>`;

const packageLinks = `${HEADER}
<Relationships xmlns="${PACKAGE}/relationships">
<Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const documentLinks = `${HEADER}
<Relationships xmlns="${PACKAGE}/relationships">
<Relationship Id="rId1" Type="${OFFICE}/styles" Target="styles.xml"/>
<Relationship Id="rId2" Type="${OFFICE}/settings" Target="settings.xml"/>
</Relationships>`;

/** Without this, Word opens the file in its mode for very old documents. */
const settings = `${HEADER}
<w:settings ${WORD}><w:compat>
<w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/>
</w:compat></w:settings>`;

/** Sizes are in half points and distances in twentieths of a point, so 24 is 12 pt. */
const styles = `${HEADER}
<w:styles ${WORD}>
<w:docDefaults><w:rPrDefault><w:rPr>
<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:noProof/>
<w:sz w:val="24"/><w:szCs w:val="24"/>
</w:rPr></w:rPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/>
<w:pPr><w:jc w:val="center"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/>
<w:basedOn w:val="Normal"/><w:pPr><w:jc w:val="center"/></w:pPr>
<w:rPr><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/>
<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>
<w:pPr><w:keepNext/><w:spacing w:before="280"/><w:outlineLvl w:val="0"/></w:pPr>
<w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="character" w:styleId="Total"><w:name w:val="Total"/>
<w:rPr><w:color w:val="FFFFFF"/><w:shd w:val="clear" w:color="auto" w:fill="${TOTAL_COLOR}"/></w:rPr>
</w:style>
</w:styles>`;

const toRun = (text: string, style?: string) =>
  `<w:r>${style ? `<w:rPr><w:rStyle w:val="${style}"/></w:rPr>` : ''}` +
  `<w:t xml:space="preserve">${escapeMarkup(text)}</w:t></w:r>`;

type ParagraphOptions = {
  style?: string;
  /** Stays on the same page as the next one. */
  keepNext?: boolean;
};

const toParagraph = (runs: string, { style = 'Normal', keepNext }: ParagraphOptions = {}) =>
  `<w:p><w:pPr><w:pStyle w:val="${style}"/>${keepNext ? '<w:keepNext/>' : ''}</w:pPr>` +
  `${runs}</w:p>`;

const toLine = (
  { label, value, note, isTotal }: DocumentLine,
  index: number,
  lines: DocumentLine[]
) =>
  toParagraph(
    isTotal
      ? toRun(`${label}:`, 'Total') + toRun(` ${value}`)
      : toRun(`${label} - ${value}${note ? ` (${note})` : ''}`),
    { keepNext: index < lines.length - 1 } // A category stays on one page if it fits there.
  );

/** The bytes of a Word file. */
export function toDocx({ title, subtitle, sections }: ReportDocument) {
  const paragraphs = [
    toParagraph(toRun(title), { style: 'Title' }),
    toParagraph(toRun(subtitle), { style: 'Subtitle' }),
    ...sections.flatMap((section) => [
      toParagraph(toRun(section.title), { style: 'Heading1' }),
      ...section.lines.map(toLine),
    ]),
  ];
  // A4 with the margins of the user's own files, 2.54 cm.
  const page =
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" ' +
    'w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr>';
  const document = `${HEADER}
<w:document ${WORD}><w:body>
${paragraphs.join('\n')}
${page}</w:body></w:document>`;

  return zipSync({
    '[Content_Types].xml': strToU8(contentTypes),
    '_rels/.rels': strToU8(packageLinks),
    'word/document.xml': strToU8(document),
    'word/_rels/document.xml.rels': strToU8(documentLinks),
    'word/styles.xml': strToU8(styles),
    'word/settings.xml': strToU8(settings),
  });
}
