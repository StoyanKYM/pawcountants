Live: https://stoyankym.github.io/pawcountants-site/

# Pawcountants

Personal expense app for Android: scan receipts, sort expenses, export monthly and yearly reports.

**Status:** early development, in English and Bulgarian.

- **Scan** the QR code of a Bulgarian receipt, and the amount and the date are filled in.
- **Home** shows what you spent and saved each month. Add, change, delete and search expenses, and split one receipt into several categories. While you type a description, it suggests what you used before.
- **Reports** sums up a month or a whole year. Share it as a PDF, a Word file or an Excel table.
- **Settings** has your categories, the recurring expenses, the language, the light or dark theme, a backup of everything in one file, and two ways to write to us.

It is completely free, without ads and without registration.

## Privacy

We do not collect anything: no names, no receipts, no spending habits. The expenses stay in a database on your phone, and a backup file goes only where you send it.

One part comes from Google: the reader of the QR codes (ML Kit). It reads them on the phone and does not send the receipts anywhere, but it reports to Google how the reader works, together with technical data about the phone and the app. See [the terms of ML Kit](https://developers.google.com/ml-kit/terms).

The only thing that the app asks for is the camera. The whole [privacy policy](https://stoyankym.github.io/pawcountants-site/privacy.html) is on the [website](https://stoyankym.github.io/pawcountants-site/).

## Feedback

Found a problem, or have an idea? Open **Settings → Feedback** in the app, [write here on GitHub](https://github.com/StoyanKYM/pawcountants/issues/new/choose) or send an email to [thunder_game@abv.bg](mailto:thunder_game@abv.bg).

Everybody can read what is on GitHub, so leave out receipts, backup files and personal details.

## Run it on your phone

You need [Node.js](https://nodejs.org) 24 LTS (or 22.13+) and the **Expo Go** app from Google Play. The phone and the computer must be on the same Wi-Fi.

```bash
npm install
npm start
```

Open Expo Go and scan the QR code from the terminal. If the phone cannot connect, stop it and run `npx expo start --tunnel ngrok`.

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
| `src/constants/` | Colors, fonts, spacing and corner sizes, and where people can write to us |
| `src/db/` | The database on the phone (SQLite): tables and queries |
| `src/hooks/` | Shared React hooks |
| `src/lib/` | Small helpers for money, dates, totals, receipts, recurring payments and files |
| `src/i18n/` | All texts the user sees, in English and Bulgarian |
| `src/__tests__/` | Tests |
| `.github/` | The forms for a problem and for an idea on GitHub |
| `plugins/` | What is left out of the Android app |
| `scripts/` | Writes the list of licenses that the app shows |
| `__mocks__/` | Stand-ins for the parts of the phone, like its database and camera, used only by the tests |
| `design/` | Design documents |
| `receipts/` | Sample receipts for testing. Local only, ignored by Git |

## License

Copyright (C) 2026 Stoyan

Pawcountants is free software under the [GNU General Public License, version 3](LICENSE). You may use, study, change and share it. If you share a changed version, you must share its source code under the same license.

The [additions to the license](LICENSE-ADDITIONS.md) allow the QR reader of Google. The name, the logo and the mascots are not under the GPL.

Android is a trademark of Google LLC. QR Code is a registered trademark of DENSO WAVE INCORPORATED.
