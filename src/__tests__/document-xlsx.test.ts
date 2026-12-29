import { strFromU8, unzipSync } from 'fflate';

import type { Category } from '@/db/categories';
import type { Expense, Part } from '@/db/expenses';
import { setLanguage, strings } from '@/i18n';
import { toXlsx } from '@/lib/document-xlsx';

const text = strings.document;

const toCategory = (id: number, name: string, isSaving = false): Category => ({
  id,
  name,
  isSaving,
  color: 0,
  expenseCount: 0,
  recurringCount: 0,
});
const bills = toCategory(1, 'Bills & "rent"');
const gifts = toCategory(2, 'Gifts*');
const silver = toCategory(3, 'Investments', true);
const categories = [gifts, bills, toCategory(4, 'Unused'), silver];

const toPart = ({ id, name, isSaving }: Category, amount: number): Part => ({
  categoryId: id,
  categoryName: name,
  categoryColor: 0,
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

/** Newest first, as the database gives them. */
const expenses = [
  expense('2026-12-27', '=1+1', 2340, bills, [toPart(gifts, 1000), toPart(silver, 40)]),
  expense('2026-12-05', '<Rent>', 40000, bills),
  expense('2026-03-29', '', 11263, silver),
];
const make = (period: string, list = expenses) =>
  unzipSync(toXlsx({ period, expenses: list, categories, recurring: [] }));

type File = ReturnType<typeof make>;
const read = (file: File, path: string) => strFromU8(file[path]);
/** The cells of a sheet, row by row: a text, a number, or a formula with its result. */
const readSheet = (file: File, number: number) =>
  [...read(file, `xl/worksheets/sheet${number}.xml`).matchAll(/<row [^>]*>(.*?)<\/row>/g)].map(
    ([, row]) =>
      [...row.matchAll(/<c [^>]*>(.*?)<\/c>/g)].map(([, cell]) => {
        const [, formula, value] = /^(?:<f>(.*?)<\/f>)?<v>(.*?)<\/v>$/.exec(cell) ?? [];
        if (value === undefined) {
          return cell.replace(/<[^>]+>/g, '');
        }
        return formula ? `=${formula} → ${value}` : Number(value);
      })
  );
/** The day that Excel shows for a number. */
const toDay = (value: unknown) =>
  new Date((Number(value) - 25569) * 86_400_000).toISOString().slice(0, 10);

afterEach(() => setLanguage('en'));

test('the first sheet has a row for every part of every expense, oldest first', () => {
  const [header, ...rows] = readSheet(make('2026'), 1);

  const paid = strings.payment.title;
  expect(header).toEqual(['Date', 'Description', 'Category', 'Kind', paid, 'Amount (€)']);
  expect(rows.map(([date, ...others]) => [toDay(date), ...others])).toEqual([
    ['2026-03-29', '', 'Investments', 'Savings', '', 112.63],
    ['2026-12-05', '&lt;Rent&gt;', 'Bills &amp; &quot;rent&quot;', 'Spending', '', 400],
    ['2026-12-27', '=1+1', 'Bills &amp; &quot;rent&quot;', 'Spending', '', 13],
    ['2026-12-27', '=1+1', 'Gifts*', 'Spending', '', 10],
    ['2026-12-27', '=1+1', 'Investments', 'Savings', '', 0.4],
  ]);
});

test('the summary adds up the categories of the user with formulas, savings apart', () => {
  const sum = (row: number) =>
    `=SUMPRODUCT(--('Expenses'!$C$2:$C$1005=A${row}),'Expenses'!$F$2:$F$1005)`;

  expect(readSheet(make('2026'), 2)).toEqual([
    ['Expenses 2026'],
    [text.subtitle],
    [],
    ['Category', 'Amount (€)'],
    ['Gifts*', `${sum(5)} → 10`],
    ['Bills &amp; &quot;rent&quot;', `${sum(6)} → 413`],
    [text.totalSpent, '=SUM(B5:B6) → 423'],
    [],
    ['Category', 'Amount (€)'],
    ['Investments', `${sum(10)} → 113.03`],
    [text.savings, '=SUM(B10:B10) → 113.03'],
  ]);
});

test('the formulas find their rows also with one category of each kind', () => {
  const rows = readSheet(make('2026', expenses.slice(1)), 2);

  expect(rows.slice(4).map(([name, amount]) => `${name} ${amount}`)).toStrictEqual([
    expect.stringMatching(/^Bills .*\$1002=A5\).* → 400$/),
    `${text.totalSpent} =SUM(B5:B5) → 400`,
    'undefined undefined', // An empty row between the two.
    'Category Amount (€)',
    expect.stringMatching(/^Investments .*\$1002=A9\).* → 112.63$/),
    `${text.savings} =SUM(B9:B9) → 112.63`,
  ]);
});

test('the ways of paying add up to what was spent, also when some are not known', () => {
  const [split, rentPaid, saved] = expenses;
  const paid = [
    { ...split, paidWith: 'cash' as const },
    rentPaid,
    { ...saved, paidWith: 'card' as const },
  ];
  const file = make('2026', paid);
  expect(readSheet(file, 1).map((row) => row[4])).toEqual([
    strings.payment.title,
    'Card or bank',
    '',
    'Cash',
    'Cash',
    'Cash',
  ]);

  const sum = (wanted: string) =>
    `=SUMPRODUCT(('Expenses'!$E$2:$E$1005=${wanted})*` +
    `('Expenses'!$D$2:$D$1005=&quot;Spending&quot;),'Expenses'!$F$2:$F$1005)`;
  // Only savings were paid by card, so it is not here.
  expect(readSheet(file, 2).slice(11)).toEqual([
    [],
    [strings.payment.title, 'Amount (€)'],
    ['Cash', `${sum('A14')} → 23`],
    ['Not said', `${sum('&quot;&quot;')} → 400`],
    [text.totalSpent, '=SUM(B14:B15) → 423'],
  ]);

  // Without savings the list moves up.
  const [, , ...rows] = readSheet(make('2026-12', [{ ...rentPaid, paidWith: 'crypto' }]), 2);
  expect(rows.at(-2)).toEqual(['Crypto', expect.stringContaining('=A9)*(')]);
  expect(rows.at(-1)).toEqual([text.totalSpent, '=SUM(B9:B9) → 400']);
});

test('a year has a sheet with its months, and a month does not', () => {
  const months = readSheet(make('2026'), 3);
  expect(months[0]).toEqual(['Month', 'Spending', 'Savings']);
  expect(months.map(([name]) => name)).toEqual(['Month', 'March', 'December', 'Total']);
  expect(months[2][1]).toBe(
    "=SUMPRODUCT((MONTH('Expenses'!$A$2:$A$1005)=12)*('Expenses'!$D$2:$D$1005=B$1),'Expenses'!$F$2:$F$1005) → 423"
  );
  expect(months[2][2]).toContain('=C$1)');
  expect(months[1].slice(1).map((cell) => String(cell).split(' → ')[1])).toEqual(['0', '112.63']);
  expect(months[3].slice(1)).toEqual(['=SUM(B2:B3) → 423', '=SUM(C2:C3) → 113.03']);

  expect(Object.keys(make('2026-12')).sort()).toEqual([
    '[Content_Types].xml',
    '_rels/.rels',
    'xl/_rels/workbook.xml.rels',
    'xl/styles.xml',
    'xl/workbook.xml',
    'xl/worksheets/sheet1.xml',
    'xl/worksheets/sheet2.xml',
  ]);
});

test('without spending, or without savings, the summary has only the other one', () => {
  const onlySavings = readSheet(make('2026-03', [expenses[2]]), 2);
  expect(onlySavings.slice(3).map(([name]) => name)).toEqual([
    'Category',
    'Investments',
    text.savings,
  ]);
  expect(onlySavings.at(-1)![1]).toBe('=SUM(B5:B5) → 112.63');

  const onlySpending = readSheet(make('2026-12', [expenses[1]]), 2);
  expect(onlySpending.slice(3).map(([name]) => name)).toEqual([
    'Category',
    'Bills &amp; &quot;rent&quot;',
    text.totalSpent,
  ]);
});

test('every part of the file is named where Excel looks for it', () => {
  const file = make('2026');
  const types = read(file, '[Content_Types].xml');
  const links = read(file, 'xl/_rels/workbook.xml.rels');
  const workbook = read(file, 'xl/workbook.xml');

  for (const number of [1, 2, 3]) {
    expect(types).toContain(`PartName="/xl/worksheets/sheet${number}.xml"`);
    expect(links).toMatch(new RegExp(`Id="rId${number}" [^>]*Target="worksheets/sheet${number}.xml"`));
    expect(workbook).toContain(`sheetId="${number}" r:id="rId${number}"`);
  }
  expect(links).toContain('Target="styles.xml"');
});

test('every cell and every column is where Excel expects it, or it refuses the file', () => {
  const file = make('2026');

  for (const [number, columns] of [
    [1, 'ABCDEF'],
    [2, 'AB'],
    [3, 'ABC'],
  ] as const) {
    const sheet = read(file, `xl/worksheets/sheet${number}.xml`);
    const rows = [...sheet.matchAll(/<row r="(\d+)">(.*?)<\/row>/g)];
    expect(rows.map(([, row]) => Number(row))).toEqual(rows.map((_, index) => index + 1));
    for (const [, row, cells] of rows) {
      const places = [...cells.matchAll(/<c r="([^"]+)"/g)].map(([, place]) => place);
      expect(places).toEqual([...columns].slice(0, places.length).map((letter) => letter + row));
    }
    expect([...sheet.matchAll(/<col min="(\d+)" max="(\d+)"/g)].map(([, ...places]) => places)).toEqual(
      [...columns].map((_, index) => [String(index + 1), String(index + 1)])
    );
  }
});

test('the file opens on the first sheet, whose header stays in view and has filters', () => {
  const file = make('2026');
  const [all, ...others] = [1, 2, 3].map((number) => read(file, `xl/worksheets/sheet${number}.xml`));

  expect(all).toContain('tabSelected="1"');
  expect(all).toContain('state="frozen"');
  expect(all).toContain('<autoFilter ref="A1:F6"/>');
  for (const sheet of others) {
    expect(sheet).not.toMatch(/tabSelected|<pane|<autoFilter/);
  }
});

test('in Bulgarian the sheets and the formulas have Bulgarian names', () => {
  setLanguage('bg');
  const file = make('2026');

  expect(read(file, 'xl/workbook.xml')).toContain('<sheet name="Разходи"');
  expect(readSheet(file, 1)[1][3]).toBe('Спестяване');
  expect(readSheet(file, 2)[4][1]).toContain("'Разходи'!$C$2");
  expect(readSheet(file, 3)[2]).toEqual([
    'Декември',
    expect.stringMatching(/ → 423$/),
    expect.stringMatching(/ → 0.4$/),
  ]);
});
