import { strings } from '@/i18n';
import { formatMonthName, formatPeriod } from '@/lib/dates';
import type { ReportContent } from '@/lib/document';
import { escapeMarkup, TOTAL_COLOR } from '@/lib/markup';
import { toContentTypes, toLinks, toOfficeFile, XML } from '@/lib/office';
import { getReport } from '@/lib/report';
import { getShares } from '@/lib/split';

const SHEET = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const text = strings.document;

/** The looks a cell can have, by their place in `cellXfs` below. */
const Style = {
  plain: 0,
  title: 1,
  header: 2,
  /** Above amounts, which stand on the right. */
  amountHeader: 3,
  date: 4,
  amount: 5,
  total: 6,
  totalAmount: 7,
};

const styles = `${XML}
<styleSheet xmlns="${SHEET}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\.mm\\.yyyy"/></numFmts>
<fonts count="3">
<font><sz val="11"/><name val="Arial"/></font>
<font><b/><sz val="11"/><name val="Arial"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
</fonts>
<fills count="4">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFEDEDED"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF${TOTAL_COLOR}"/></patternFill></fill>
</fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="8">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="right"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="4" fontId="2" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

type Cell = {
  style: number;
  /** Text, or a number. */
  value: string | number;
  /** How Excel gets the number. Then `value` is what a program without formulas shows. */
  formula?: string;
};

const toText = (value: string, style = Style.plain): Cell => ({ value, style });
/** Excel counts euro, not cents. */
const toAmount = (cents: number, formula?: string, style = Style.amount): Cell => ({
  value: cents / 100,
  formula,
  style,
});
/** Excel counts the days since 30 December 1899. The computer counts from 1970. */
const toDate = (date: string): Cell => ({
  value: Date.parse(date) / 86_400_000 + 25_569,
  style: Style.date,
});

function toCell({ value, formula, style }: Cell, column: number, row: number) {
  const place = `r="${'ABCDEF'[column]}${row}" s="${style}"`;
  if (typeof value === 'string') {
    // As plain text, so that a description like "=1+1" never runs as a formula.
    return `<c ${place} t="inlineStr"><is><t xml:space="preserve">${escapeMarkup(value)}</t></is></c>`;
  }
  return `<c ${place}>${formula ? `<f>${escapeMarkup(formula)}</f>` : ''}<v>${value}</v></c>`;
}

type Sheet = {
  name: string;
  /** In characters. */
  widths: number[];
  /** The first row stays in view, and gets buttons that filter and sort. */
  isTable?: boolean;
  rows: Cell[][];
};

function toSheet({ widths, isTable, rows }: Sheet, index: number) {
  const pane = '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>';
  const columns = widths.map(
    (width, column) => `<col min="${column + 1}" max="${column + 1}" width="${width}" customWidth="1"/>`
  );
  const lines = rows.map((cells, row) => {
    const inside = cells.map((cell, column) => toCell(cell, column, row + 1)).join('');
    return `<row r="${row + 1}">${inside}</row>`;
  });

  return `${XML}
<worksheet xmlns="${SHEET}">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView${index === 0 ? ' tabSelected="1"' : ''} workbookViewId="0">${isTable ? pane : ''}</sheetView></sheetViews>
<cols>${columns.join('')}</cols>
<sheetData>
${lines.join('\n')}
</sheetData>
${isTable ? `<autoFilter ref="A1:${'ABCDEF'[widths.length - 1]}${rows.length}"/>` : ''}
<pageSetup paperSize="9" fitToHeight="0"/>
</worksheet>`;
}

const toHeader = (names: string[], amounts: string[]) => [
  ...names.map((name) => toText(name, Style.header)),
  ...amounts.map((name) => toText(name, Style.amountHeader)),
];

/** The sum of the cells above, from row `first` to row `last`. */
const toTotal = (label: string, cents: number, column: string, first: number, last: number) => [
  toText(label, Style.total),
  toAmount(cents, `SUM(${column}${first}:${column}${last})`, Style.totalAmount),
];

/**
 * The bytes of an Excel file. The first sheet has a row for every expense, and for every part of
 * a split one. The other sheets add them up with formulas, so a change in the first one counts.
 */
export function toXlsx({ period, expenses, categories }: ReportContent) {
  const { spendingTotals, savingsTotals, paymentTotals, spent, saved, months, monthsSaved } =
    getReport(expenses);
  const isYear = period.length === 4;

  const rows = [...expenses].reverse().flatMap((expense) =>
    getShares(expense).map((share) => [
      toDate(expense.date),
      toText(expense.description),
      toText(share.categoryName),
      toText(share.isSaving ? text.saving : text.spending),
      toText(expense.paidWith ? strings.payment[expense.paidWith] : ''),
      toAmount(share.amount),
    ])
  );
  /** A column of the first sheet, with room for rows that the user adds below. */
  const column = (letter: string) =>
    `'${text.expensesSheet}'!$${letter}$2:$${letter}$${rows.length + 1000}`;

  const all: Sheet = {
    name: text.expensesSheet,
    widths: [13, 34, 26, 14, 20, 14],
    isTable: true,
    rows: [
      toHeader(
        [text.date, text.description, text.category, text.kind, strings.payment.title],
        [text.amount]
      ),
      ...rows,
    ],
  };

  /** The categories of one kind, in the order of the user. `row` is where they start. */
  function getCategories(totals: typeof spendingTotals, row: number) {
    return categories
      .flatMap(({ id }) => totals.find((total) => total.id === id) ?? [])
      .map(({ name, total }, index) => [
        toText(name),
        // Unlike SUMIF, this finds a category called "Gifts*" too.
        toAmount(total, `SUMPRODUCT(--(${column('C')}=A${row + index}),${column('F')})`),
      ]);
  }
  const header = toHeader([text.category], [text.amount]);
  const spending = getCategories(spendingTotals, 5);
  const savingsRow = spending.length > 0 ? 5 + spending.length + 3 : 5;
  const savings = getCategories(savingsTotals, savingsRow);

  const paymentsRow = savings.length > 0 ? savingsRow + savings.length + 3 : savingsRow;
  const byPayment = paymentTotals.map(({ payment, total }, index) => {
    // An expense that does not say how it was paid has an empty cell.
    const wanted = payment ? `A${paymentsRow + index}` : '""';
    return [
      toText(strings.payment[payment ?? 'unknown']),
      toAmount(
        total,
        `SUMPRODUCT((${column('E')}=${wanted})*(${column('D')}="${text.spending}"),${column('F')})`
      ),
    ];
  });

  const summary: Sheet = {
    name: text.summarySheet,
    widths: [34, 14],
    rows: [
      [toText(text.title(formatPeriod(period)), Style.title)],
      [toText(text.subtitle)],
      [],
      ...(spending.length > 0
        ? [header, ...spending, toTotal(text.totalSpent, spent, 'B', 5, 4 + spending.length)]
        : []),
      ...(spending.length > 0 && savings.length > 0 ? [[]] : []),
      ...(savings.length > 0
        ? [
            header,
            ...savings,
            toTotal(text.savings, saved, 'B', savingsRow, savingsRow + savings.length - 1),
          ]
        : []),
      ...(byPayment.length > 0
        ? [
            [],
            toHeader([strings.payment.title], [text.amount]),
            ...byPayment,
            toTotal(
              text.totalSpent,
              spent,
              'B',
              paymentsRow,
              paymentsRow + byPayment.length - 1
            ),
          ]
        : []),
    ],
  };

  const used = months.flatMap((amount, index) =>
    amount === null ? [] : { index, spent: amount, saved: monthsSaved[index] }
  );
  /** What was spent (column B) or saved (column C) in a month. */
  const inMonth = (index: number, letter: 'B' | 'C') =>
    `SUMPRODUCT((MONTH(${column('A')})=${index + 1})*(${column('D')}=${letter}$1),${column('F')})`;
  const byMonth: Sheet = {
    name: text.monthsSheet,
    widths: [20, 14, 14],
    rows: [
      toHeader([text.month], [text.spending, text.saving]),
      ...used.map(({ index, spent: monthSpent, saved: monthSaved }) => [
        toText(formatMonthName(`${period}-${String(index + 1).padStart(2, '0')}`)),
        toAmount(monthSpent, inMonth(index, 'B')),
        toAmount(monthSaved, inMonth(index, 'C')),
      ]),
      [
        ...toTotal(text.total, spent, 'B', 2, 1 + used.length),
        toAmount(saved, `SUM(C2:C${1 + used.length})`, Style.totalAmount),
      ],
    ],
  };

  const sheets = [all, summary, ...(isYear ? [byMonth] : [])];
  const paths = sheets.map((_, index) => `worksheets/sheet${index + 1}.xml`);
  const workbook = `${XML}
<workbook xmlns="${SHEET}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<bookViews><workbookView/></bookViews>
<sheets>${sheets
    .map(
      ({ name }, index) =>
        `<sheet name="${escapeMarkup(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`
    )
    .join('')}</sheets>
</workbook>`;

  return toOfficeFile({
    '[Content_Types].xml': toContentTypes([
      ['/xl/workbook.xml', `${TYPE}.sheet.main+xml`],
      ['/xl/styles.xml', `${TYPE}.styles+xml`],
      ...paths.map((path): [string, string] => [`/xl/${path}`, `${TYPE}.worksheet+xml`]),
    ]),
    '_rels/.rels': toLinks([['officeDocument', 'xl/workbook.xml']]),
    'xl/workbook.xml': workbook,
    'xl/_rels/workbook.xml.rels': toLinks([
      ...paths.map((path): [string, string] => ['worksheet', path]),
      ['styles', 'styles.xml'],
    ]),
    'xl/styles.xml': styles,
    ...Object.fromEntries(sheets.map((sheet, index) => [`xl/${paths[index]}`, toSheet(sheet, index)])),
  });
}
