/**
 * Every text the user can see lives here, never inside a screen.
 * To add a language, copy this file (for example bg.ts) and translate the values.
 */
export const en = {
  loadFailed: 'Your data could not be loaded. Please restart the app.',
  saveFailed: 'The change could not be saved. Please try again.',
  home: {
    title: 'Home',
    heading: 'Your expenses',
    subtitle: 'Add them here. The fox does the math.',
    recent: 'Recent expenses',
    hint: 'Tap an expense to change or delete it.',
    empty: 'No expenses yet. Add your first one below.',
  },
  scan: {
    title: 'Scan',
    heading: 'Scan a receipt',
    description: 'The kiwi is still learning to read receipts. Scanning is coming soon.',
  },
  reports: {
    title: 'Reports',
    heading: 'Your reports',
    description: 'The hedgehog is putting the folders in order. Reports are coming soon.',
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
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    deleteThis: 'Delete expense',
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteWarning: (amount: string, date: string) =>
      `${amount} on ${date}. This cannot be undone.`,
    saveFailed: 'The expense could not be saved. Please try again.',
    deleteFailed: 'The expense could not be deleted. Please try again.',
  },
  categories: {
    title: 'Categories',
    hint: 'Every expense belongs to one of these. Tap a name to change it.',
    add: 'Add category',
    addTitle: 'New category',
    renameTitle: 'Rename category',
    nameLabel: 'Category name',
    nameTaken: 'You already have a category with this name.',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteWarning: 'This cannot be undone.',
    moveExpenses: (count: number) =>
      count === 1
        ? 'It has 1 expense. Choose where to move it:'
        : `It has ${count} expenses. Choose where to move them:`,
    rename: (name: string) => `Rename ${name}`,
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
