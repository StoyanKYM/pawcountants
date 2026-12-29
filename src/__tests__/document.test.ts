import { strFromU8, unzipSync } from 'fflate';

import type { Category } from '@/db/categories';
import type { Expense, Part } from '@/db/expenses';
import type { Recurring } from '@/db/recurring';
import { strings } from '@/i18n';
import { getDocument, type ReportDocument } from '@/lib/document';
import { toDocx } from '@/lib/document-docx';
import { toHtml } from '@/lib/document-html';

const text = strings.document;

const toCategory = (id: number, name: string, isSaving = false): Category => ({
  id,
  name,
  isSaving,
  color: 0,
  expenseCount: 0,
  recurringCount: 0,
});
const bills = toCategory(1, 'Bills');
const gifts = toCategory(2, 'Gifts');
const silver = toCategory(3, 'Investments', true);
const unused = toCategory(4, 'Health');
const categories = [bills, gifts, unused, silver];

const toPart = ({ id, name, color, isSaving }: Category, amount: number): Part => ({
  categoryId: id,
  categoryName: name,
  categoryColor: color,
  isSaving,
  amount,
});

let lastId = 0;
const expense = (
  date: string,
  description: string,
  amount: number,
  category: Category,
  parts: Part[] = []
): Expense => ({
  ...toPart(category, amount),
  id: ++lastId,
  currency: 'EUR',
  date,
  description,
  paidWith: null,
  parts,
});

const recurring = (name: string, everyMonths: number, amount: number | null): Recurring => ({
  id: 1,
  name,
  amount,
  everyMonths,
  currency: 'EUR',
  categoryId: 1,
  categoryName: 'Bills',
  categoryColor: 0,
  day: 14,
  nextDate: '2027-02-14',
});

/** The document as plain text, the way a person reads it. */
const read = ({ title, sections }: ReportDocument) => [
  title,
  ...sections.map((section) =>
    [
      section.title,
      ...section.lines.map(({ label, value, note }) =>
        [`${label} - ${value}`, note && `(${note})`].filter(Boolean).join(' ')
      ),
    ].join('\n')
  ),
];

/** Newest first, as the database gives them. */
const december = [
  expense('2026-12-27', 'Billa', 2340, bills, [toPart(gifts, 1000)]),
  expense('2026-12-20', 'caligo', 1450, gifts),
  expense('2026-12-12', 'Caligo', 1600, gifts),
  expense('2026-12-10', 'Silver', 11263, silver),
  expense('2026-12-05', 'Rent', 40000, bills),
  expense('2026-12-01', '', 5, bills),
];

test('a month lists savings first, then every category with its lines, then a summary', () => {
  const document = getDocument({ period: '2026-12', expenses: december, categories, recurring: [] });

  expect(read(document)).toEqual([
    'Expenses December 2026',
    'Investments\nSilver - 112.63 (10 Dec)\nTotal - 112.63',
    `Bills\n${text.noDescription} - 0.05 (1 Dec)\nRent - 400.00 (5 Dec)\nBilla - 13.40 (27 Dec)\nTotal - 413.45`,
    'Gifts\nCaligo - 30.50 (2 times)\nBilla - 10.00 (27 Dec)\nTotal - 40.50',
    `${text.monthSummary}\nBills - 413.45\nGifts - 40.50\nTotal spent - 453.95\n${text.savings} - 112.63`,
  ]);
});

test('without savings, the summary does not mention them', () => {
  const expenses = [expense('2026-12-05', 'Rent', 40000, bills)];
  const { sections } = getDocument({ period: '2026-12', expenses, categories, recurring: [] });

  expect(sections.at(-1)!.lines.map(({ label }) => label)).toEqual(['Bills', 'Total spent']);
  // Only the totals get the color of a total.
  expect(sections.map(({ lines }) => lines.map(({ isTotal = false }) => isTotal))).toEqual([
    [false, true],
    [false, true],
  ]);
});

test('the ways of paying follow the summary, without the savings', () => {
  const [billa, , , silverCoin, rent] = december;
  const expenses = [
    { ...billa, paidWith: 'cash' as const },
    { ...silverCoin, paidWith: 'crypto' as const },
    { ...rent, paidWith: 'card' as const },
    december[5],
  ];
  const document = getDocument({ period: '2026-12', expenses, categories, recurring: [] });

  expect(read(document).at(-1)).toBe(
    `${strings.payment.title}\nCash - 23.40\nCard or bank - 400.00\nNot said - 0.05`
  );
});

test('a year puts the same expenses on one line, and adds the months', () => {
  const expenses = [...december, expense('2026-03-05', 'Rent', 40000, bills)];
  const [title, , billsLines, , ...rest] = read(
    getDocument({ period: '2026', expenses, categories, recurring: [] })
  );

  expect(title).toBe('Expenses 2026');
  expect(billsLines).toContain('Rent - 800.00 (2 times)');
  expect(rest).toEqual([
    expect.stringContaining(text.yearSummary),
    `${text.byMonth}\nMarch - 400.00\nDecember - 453.95`,
  ]);
});

test('two parts of one expense in the same category count as one time', () => {
  const split = expense('2026-12-27', 'Billa', 2340, bills, [
    toPart(gifts, 100),
    toPart(gifts, 200),
  ]);
  const document = getDocument({
    period: '2026-12',
    expenses: [split],
    categories,
    recurring: [],
  });

  expect(read(document)[2]).toBe('Gifts\nBilla - 3.00 (27 Dec)\nTotal - 3.00');
});

test('only yearly payments are coming up, also with an amount that changes', () => {
  const document = getDocument({
    period: '2026-12',
    expenses: december,
    categories,
    recurring: [
      recurring('Rent', 1, 40000),
      recurring('Insurance', 12, 12500),
      recurring('Vignette', 12, null),
    ],
  });

  expect(read(document).at(-1)).toBe(
    `${text.yearly}\nInsurance - 125.00 (14 Feb 2027)\nVignette - ? (14 Feb 2027)`
  );
});

describe('the files', () => {
  const nasty = 'Tom & "Jerry" <b>\u0007\uD83D край 💊';
  const document: ReportDocument = {
    title: nasty,
    subtitle: 'Subtitle',
    sections: [
      {
        title: nasty,
        lines: [
          { label: nasty, value: '1.00', note: nasty },
          { label: 'Total', value: '1.00', isTotal: true },
        ],
      },
    ],
  };
  const safe = 'Tom &amp; &quot;Jerry&quot; &lt;b&gt; край 💊';
  const count = (whole: string, part: string) => whole.split(part).length - 1;

  test('the PDF page shows every text as it was typed, and nothing of it runs as code', () => {
    const html = toHtml(document);
    expect(count(html, safe)).toBe(5); // The tab title, the title, the category, the line, the note.
    expect(html).not.toContain('<b>');
    expect(html).toContain('<span class="total">Total:</span> 1.00');
  });

  test('the Word file has all its parts and the same texts', () => {
    const files = unzipSync(toDocx(document));
    expect(Object.keys(files).sort()).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'word/_rels/document.xml.rels',
      'word/document.xml',
      'word/settings.xml',
      'word/styles.xml',
    ]);

    const xml = strFromU8(files['word/document.xml']);
    expect(count(xml, safe)).toBe(4);
    expect(xml).toContain('<w:rStyle w:val="Total"/></w:rPr><w:t xml:space="preserve">Total:</w:t>');
    // Every line stays on the page of the next one, but nothing comes after the last.
    expect(count(xml, '<w:keepNext/>')).toBe(1);
    // Every tag that opens also closes.
    expect(count(xml, '<w:p>')).toBe(count(xml, '</w:p>'));
    expect(count(xml, '<w:r>')).toBe(count(xml, '</w:r>'));
  });
});
