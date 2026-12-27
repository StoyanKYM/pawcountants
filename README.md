# Smart Reports

Personal expense app for Android: scan receipts, sort expenses, export monthly and yearly reports.

**Status:** early development. Scan the QR code of a Bulgarian receipt and the amount and date are filled in. Home shows what you spent and saved each month, and Reports sums up a month or a whole year, which you can share as a PDF or a Word file. You can add, change and delete expenses there, and split one receipt into several categories. Recurring expenses add themselves, or Home asks for the amount when it is different every time. They, your categories and the light or dark theme are in Settings, where you can also save everything to a backup file and restore it.

## Run it on your phone

You need [Node.js](https://nodejs.org) 24 LTS (or 22.13+) and the **Expo Go** app from Google Play. The phone and the computer must be on the same Wi-Fi.

```bash
npm install
npm start
```

Open Expo Go and scan the QR code from the terminal. If the phone cannot connect, stop it and run `npx expo start --tunnel`.

## Check the code

```bash
npm run check
```

This runs the type check, the linter and the tests.

## Structure

| Path | What it holds |
| --- | --- |
| `src/app/` | Screens. Every file is one screen, `_layout.tsx` holds the bottom tabs |
| `src/components/` | Reusable interface parts |
| `src/constants/theme.ts` | Colors, fonts, spacing and corner sizes |
| `src/db/` | The database on the phone (SQLite): tables and queries |
| `src/hooks/` | Shared React hooks |
| `src/lib/` | Small helpers for money, dates, totals, receipts, recurring payments and files |
| `src/i18n/` | All texts the user sees |
| `src/__tests__/` | Tests |
| `__mocks__/` | Stand-ins for the parts of the phone, like its database and camera, used only by the tests |
| `design/` | Design documents |
| `receipts/` | Sample receipts for testing. Local only, ignored by Git |

## Roadmap

- [x] 0. Skeleton
- [x] 1. Categories: add, rename, reorder, delete
- [x] 2. Add an expense by hand
- [x] 3. Edit and delete an expense
- [x] 4. Current month on Home, with savings apart from spending
- [x] 5. Recurring expenses: monthly or yearly, added automatically or with a reminder
- [x] 6. Scan the receipt QR code: total, date, duplicates, last category and description of the cash register
- [x] 7. Split one expense into several categories
- [x] 8. Monthly and yearly reports
- [x] 9. Share a report as a PDF or a Word file
- [x] 10. Backup: save everything to a file, and restore it on this or another phone
- [ ] 11. Last of all: read the store and items from a photo with AI, using your own API key

## License

Copyright (C) 2026 Stoyan

Smart Reports is free software under the [GNU General Public License, version 3](LICENSE). You may use, study, change and share it. If you share a changed version, you must share its source code under the same license.
