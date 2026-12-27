import type { DocumentLine, ReportDocument } from '@/lib/document';
import { escapeMarkup, TOTAL_COLOR } from '@/lib/markup';

const css = `
  @page { size: A4; margin: 2.5cm; }
  body { margin: 0; font: 12pt/1.25 Arial, sans-serif; color: #000; }
  h1, h2 { margin: 0; font-size: 12pt; }
  h1, .subtitle { text-align: center; }
  .subtitle { font-size: 10pt; }
  /* A category stays on one page if it fits there. */
  section { margin-top: 14pt; break-inside: avoid; }
  p { margin: 0; overflow-wrap: anywhere; }
  .total { color: #fff; background: #${TOTAL_COLOR}; print-color-adjust: exact;
    -webkit-print-color-adjust: exact; }
`;

function toLine({ label, value, note, isTotal }: DocumentLine) {
  if (isTotal) {
    return `<p><span class="total">${escapeMarkup(label)}:</span> ${escapeMarkup(value)}</p>`;
  }
  return `<p>${escapeMarkup(`${label} - ${value}${note ? ` (${note})` : ''}`)}</p>`;
}

/** The page that the phone turns into a PDF. */
export function toHtml({ title, subtitle, sections }: ReportDocument) {
  const body = sections.map(
    (section) =>
      `<section><h2>${escapeMarkup(section.title)}</h2>\n` +
      `${section.lines.map(toLine).join('\n')}</section>`
  );

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeMarkup(title)}</title>
<style>${css}</style>
</head>
<body>
<h1>${escapeMarkup(title)}</h1>
<p class="subtitle">${escapeMarkup(subtitle)}</p>
${body.join('\n')}
</body>
</html>`;
}
