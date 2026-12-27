/**
 * Every text the user can see lives here, never inside a screen.
 * To add a language, copy this file (for example bg.ts) and translate the values.
 */
export const en = {
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  loadFailed: 'Your data could not be loaded. Please restart the app.',
  saveFailed: 'The change could not be saved. Please try again.',
  error: {
    title: 'Something went wrong',
    description:
      'Your saved expenses are still on this phone. Try again. If that does not help, close the app and open it again.',
    retry: 'Try again',
    details: (message: string) => `Details: ${message}`,
  },
  home: {
    title: 'Home',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    spent: 'Spent',
    saved: (amount: string) => `Savings ${amount}`,
    byCategory: 'By category',
    savings: 'Savings',
    all: 'Expenses',
    hint: 'Tap an expense to change or delete it.',
    empty: (month: string) => `No expenses in ${month}.`,
  },
  reminders: {
    title: 'Waiting for an amount',
    hint: 'These are different every time. Tap one to enter the amount.',
    enter: 'Enter',
    enterHint: 'Opens the form, to enter the amount or skip it',
    skip: 'Skip this time',
    skipHint: (date: string) => `Adds nothing. Home asks again on ${date}.`,
    skipFailed: 'The reminder could not be skipped. Please try again.',
  },
  scan: {
    title: 'Scan',
    heading: 'Scan a receipt',
    hint: 'Point the camera at the QR code on the receipt.',
    otherCode: 'Not a receipt code. Try another one on the paper.',
    lightOn: 'Turn on the light',
    lightOff: 'Turn off the light',
    permission: 'The camera is needed to read the QR code on the receipt. No picture is saved.',
    allow: 'Allow camera',
    blocked: 'The camera is off for this app. You can allow it in the settings of your phone.',
    openSettings: 'Open settings',
    again: 'Scan another receipt',
    added: 'Added',
    addedDetails: (amount: string, date: string) => `${amount} on ${date}. You can see it on Home.`,
    duplicate: 'Already added',
    duplicateDetails: (name: string, amount: string, date: string) =>
      `You have added this receipt before: ${name}, ${amount} on ${date}. Nothing was added now.`,
    cancelled: 'Nothing was added',
    cancelledDetails: 'You left the form without saving.',
    failed: 'That did not work',
    readFailed: 'Your data could not be read. Please try again.',
    cameraFailed: 'The camera could not start. Close other apps that use it and try again.',
  },
  reports: {
    title: 'Reports',
    monthTitle: (month: string) => `Your Month Wrapped ${month}`,
    yearTitle: (year: string) => `Your Year Wrapped ${year}`,
    month: 'Month',
    year: 'Year',
    previousYear: 'Previous year',
    nextYear: 'Next year',
    bars: 'Spent each month',
    barsHint: 'Tap a month to open it.',
    barHint: 'Opens the report of this month',
    highlights: 'Highlights',
    compared: (period: string) => `Compared with ${period}`,
    more: (amount: string) => `${amount} more`,
    less: (amount: string) => `${amount} less`,
    same: 'The same',
    soFar: 'So far. It is not over yet.',
    mostExpensiveMonth: 'Most expensive month',
    top: 'Most of it went to',
    share: (percent: number) => `${percent}% of what you spent`,
    biggest: 'Biggest expense',
    count: 'Number of expenses',
    average: (amount: string) => `${amount} a month`,
    averageHint: (months: number) => `The averages are for the ${months} months with expenses.`,
  },
  settings: {
    title: 'Settings',
    logo: 'Smart Reports: scan, track, organize',
  },
  appearance: {
    title: 'Appearance',
    hint: 'System uses the light or dark theme of your phone.',
    system: 'System',
    light: 'Light',
    dark: 'Dark',
  },
  expenses: {
    add: 'Add expense',
    addTitle: 'New expense',
    editTitle: 'Edit expense',
    editHint: 'Opens the expense, to change or delete it',
    amount: 'Amount (€)',
    amountError: 'Enter an amount, for example 12.50.',
    description: 'Description (optional)',
    descriptionHint: 'For example Barber',
    date: 'Date',
    today: 'Today',
    previousDay: 'Previous day',
    nextDay: 'Next day',
    category: 'Category',
    categoryError: 'Choose a category.',
    deleteThis: 'Delete expense',
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteWarning: (amount: string, date: string) =>
      `${amount} on ${date}. This cannot be undone.`,
    saveFailed: 'The expense could not be saved. Please try again.',
    deleteFailed: 'The expense could not be deleted. Please try again.',
  },
  split: {
    title: 'Split',
    start: 'Split into categories',
    add: 'Split off another part',
    rest: (amount: string) => `The rest, ${amount}, stays in the category above.`,
    tooMuch: (amount: string) => `The parts together must be less than ${amount}.`,
    addTitle: 'New part',
    editTitle: 'Edit part',
    editHint: 'Opens the part, to change or remove it',
    amount: 'Amount of this part (€)',
    amountError: (limit: string) => `Enter an amount below ${limit}.`,
    done: 'Done',
    remove: 'Remove this part',
    removeHint: 'Its amount goes back to the main category.',
  },
  recurring: {
    title: 'Recurring expenses',
    hint: 'Rent, bills and subscriptions. Tap one to change or stop it.',
    add: 'Add recurring expense',
    addTitle: 'New recurring expense',
    editTitle: 'Edit recurring expense',
    editHint: 'Opens the recurring expense, to change or stop it',
    name: 'Name',
    nameHint: 'For example Rent',
    nameError: 'Enter a name.',
    isFixed: 'Is the amount always the same?',
    fixed: 'Yes',
    notFixed: 'No, it changes',
    varies: 'Varies',
    askedFor: 'Home asks you for it every time.',
    repeats: 'Repeats',
    every: (months: number) => (months === 12 ? 'Every year' : 'Every month'),
    nextDate: 'Next payment',
    next: (date: string) => `next ${date}`,
    waiting: 'waiting',
    /** `due` is how many payments are today or earlier, `next` is the first one after today. */
    fixedPlan: (due: number, next: string) => {
      if (due === 0) {
        return `Adds itself to your expenses on ${next}.`;
      }
      const added = due === 1 ? '1 expense is' : `${due} expenses are`;
      return `${added} added when you save. The next one adds itself on ${next}.`;
    },
    variesPlan: (due: number, next: string) => {
      if (due === 0) {
        return `Home asks you for the amount on ${next}.`;
      }
      const amounts = due === 1 ? 'the amount' : `${due} amounts`;
      return `Home asks you for ${amounts} when you save, and again on ${next}.`;
    },
    shortMonths: 'In shorter months it is on the last day.',
    addDueFailed:
      'Your recurring expenses could not be added. The app tries again the next time you open it.',
    deleteThis: 'Delete recurring expense',
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteWarning: 'It stops coming back. The expenses it already added stay.',
  },
  categories: {
    title: 'Categories',
    hint: 'Every expense belongs to one of these. Tap a name to change it or mark it as savings.',
    add: 'Add category',
    addTitle: 'New category',
    editTitle: 'Edit category',
    nameLabel: 'Category name',
    nameTaken: 'You already have a category with this name.',
    savings: 'Savings',
    savingsHint: 'Counted apart from what you spend',
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteWarning: 'This cannot be undone.',
    moveExpenses: (expenses: number, recurring: number) => {
      const parts = [
        expenses > 0 && (expenses === 1 ? '1 expense' : `${expenses} expenses`),
        recurring > 0 &&
          (recurring === 1 ? '1 recurring expense' : `${recurring} recurring expenses`),
      ];
      const them = expenses + recurring === 1 ? 'it' : 'them';
      return `It has ${parts.filter(Boolean).join(' and ')}. Choose where to move ${them}:`;
    },
    edit: (name: string) => `Edit ${name}`,
    moveUp: (name: string) => `Move ${name} up`,
    moveDown: (name: string) => `Move ${name} down`,
    /** Created on the first start. The user can rename them. */
    defaults: [
      'Home & Bills',
      'Entertainment',
      'Unexpected',
      'Personal & Transport',
      'Gifts',
      'Health',
      'Subscriptions',
      'Investments',
    ],
  },
};
