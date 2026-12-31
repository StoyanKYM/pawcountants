Website: https://stoyankym.github.io/pawcountants-site/

Google Play:

# Pawcountants

Three little accountants for your bills and receipts: a simple expense app for Android. Write down what you spend or scan a Bulgarian receipt, and share the report as a PDF, a Word file or an Excel table.

**Status:** tested on a phone and on its way to Google Play, in English and Bulgarian. Until then, [download the APK](https://github.com/StoyanKYM/pawcountants/releases/latest/download/Pawcountants.apk), for Android 7 or newer.

- **Scan** the QR code of a Bulgarian receipt, and the amount and the date are filled in.
- **Home** shows what you spent and saved each month. Add, change, delete and search expenses, split one receipt into several categories, and say whether you paid in cash, by card or bank, or with crypto. While you type a description, it suggests what you used before.
- **Reports** sums up a month or a whole year. Share it as a PDF, a Word file or an Excel table.
- **Settings** has your categories, the recurring expenses, the language, the light or dark theme, a backup of everything in one file, and a way to write to us.

It is completely free, without ads, subscriptions, registration or notifications.

## Privacy

We do not collect anything: no names, no receipts, no spending habits. The expenses stay in a database on your phone, and a backup file goes only where you send it. From Android 9 on, the phone can also keep a copy in your own Google account, and only one that the screen lock encrypts.

The installed app has no access to the internet. The camera is the only thing that it asks for.

One part comes from Google: the reader of the QR codes (ML Kit). It reads them on the phone, also without internet. It can tell the Google Play services on the phone which app scanned, when, and whether it worked, but not what the receipt says. See [the terms of ML Kit](https://developers.google.com/ml-kit/terms).

The whole [privacy policy](https://stoyankym.github.io/pawcountants-site/en/privacy.html) is on the [website](https://stoyankym.github.io/pawcountants-site/en/).

## Feedback

Found a problem, or have an idea? Open **Settings → Feedback** in the app, or send an email to [pawcountants@gmail.com](mailto:pawcountants@gmail.com). When the app is in Google Play, you can also leave a comment there.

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
| `src/constants/` | Colors, fonts, spacing and corner sizes, and the links that the app opens |
| `src/db/` | The database on the phone (SQLite): tables and queries |
| `src/hooks/` | Shared React hooks |
| `src/lib/` | Small helpers for money, dates, totals, receipts, recurring payments, files and errors |
| `src/i18n/` | All texts the user sees, in English and Bulgarian |
| `src/__tests__/` | Tests |
| `plugins/` | Changes to the Android app: scanners that it does not need stay out, and a copy goes to the cloud only encrypted |
| `scripts/` | Writes the list of licenses that the app shows |
| `__mocks__/` | Stand-ins for the parts of the phone, like its database and camera, used only by the tests |
| `design/` | Design documents |
| `receipts/` | Sample receipts for testing. Local only, ignored by Git |

## License

Copyright (C) 2026 Stoyan Kyumyurdjiev

Pawcountants is free software under the [GNU General Public License, version 3](LICENSE). You may use, study, change and share it. If you share a changed version, you must share its source code under the same license.

The [additions to the license](LICENSE-ADDITIONS.md) allow the QR reader of Google. The name, the logo and the mascots are not under the GPL.

Android and Google Play are trademarks of Google LLC. QR Code is a registered trademark of DENSO WAVE INCORPORATED.
