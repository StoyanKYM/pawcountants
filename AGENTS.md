# Pawcountants: project rules

- Personal expense app: scan Bulgarian receipts, sort expenses into categories, export monthly and yearly reports. Only for Android. The web version is there for tests, and there is no version for iPhone.
- Work feature by feature: write the code, test it, fix it if needed, then commit. Do not start the next feature before the current one is tested on a phone.
- Nothing is committed or pushed directly to `main`. Every change gets its own branch, and comes into `main` with a Pull Request after the test on a phone. What is in `main` can always go to people. The repository of the website works the same way.
- `npm run check` must pass before every commit.
- Every text exists in English (`src/i18n/en.ts`) and in Bulgarian (`bg.ts`). Address the user with "ти". The logo, the mascots and the name of the app are the same in every language.
- Names of months and days come from `strings.dates`, never from `toLocaleDateString`. After a change of the language the screens start again (`useRestart`), so a component may keep a text.
- User-facing texts live in `src/i18n`, colors and spacing in `src/constants/theme.ts`. Never hard-code them in a screen.
- The email for feedback is in `src/constants/links.ts`, in `README.md`, and on the website in the footer and in the privacy policy, in both languages. Change it everywhere together. People write to us by email or with a comment in Google Play. There are no GitHub Issues, because most users are not technical.
- Store money as whole cents (12.50 EUR is `1250`) together with its currency.
- Every change to the database goes through `inTransaction` (`src/db/transaction.ts`), and never one inside another.
- Read today's date with `useToday()` when it is shown. React Compiler keeps the result of `new Date()` in a component, so it goes out of date.
- A backup holds every table and is restored through the migrations, so a new step needs no extra code. When a table gets new values that the app relies on, add them to `checkValues` in `src/db/backup.ts`.
- After an `await` the user can be on another screen, or may have closed the form. Check that before opening or closing anything.
- The QR code of a receipt (Ordinance N-18) is read in `src/lib/receipt.ts`. In tests use invented codes only, never one from a real receipt.
- When the live camera cannot read the code, the user takes a picture (`src/lib/receipt-photo.ts`). It is read on the phone, whole and then in parts, and deleted at once. `deleteOldFiles` removes one that stayed because the app was closed. Never keep, show or share a picture of a receipt.
- `scanFromURLAsync` in `expo-camera` has two needs that Expo Go hides, so reading a picture must always be tested in an APK too. It loads the picture through `expo-image-loader`, which comes with `expo-image-manipulator`, and without it there is no answer and no error. And it must see the Play Store on the phone (`plugins/with-visible-play-store.js`).
- Never commit `receipts/`, `ideas/`, `store/`, a backup file, `.env` files, signing keys or API keys. The repository is public.
- Design documents go in `design/`. Follow `design/design.md`, and keep `src/constants/theme.ts` in step with it.
- A new user sees the two welcome screens once (`src/components/welcome.tsx`). They, the README and the website promise no notifications, so never add any. They also promise that we collect nothing, so a package that sends data anywhere needs the owner's yes and an honest line in README under Privacy. The tests skip these screens (`jest.setup.ts`).
- The privacy policy is in the repository `pawcountants-site`. When the app starts to keep, send or ask for anything new, change the policy first, in both languages.
- The app needs one permission, the camera. Packages bring others, and `blockedPermissions` in `app.json` keeps them out. The internet is blocked too, and the app, the README and the website promise it: never add a feature that needs it. Links open in the browser through `openLink`. After a new package, check the permissions again (`npx expo prebuild --platform android` in a copy of the project).
- Icons are letters of a font. Use `Icon`, never `SymbolView` alone, or they outgrow their buttons when the text of the phone is large. Look at a new screen with the largest text too.
- Files that the app makes to share hold expenses. They go through `makeFile` in `src/lib/share.ts`, and `deleteOldFiles` removes them after a day. The privacy policy says so.
- Home may ask for a comment in Google Play (`src/db/review.ts`): after 14 days, again three months after every "not now", and never after a tap on "Leave a comment". A backup or a payment that waits comes first, so there is never more than one card. After an error there is none until the next day or the next start of the app. It stays a card, never a window over the app. Never offer anything for a comment, and never ask first whether the user is happy: Google Play forbids it. Google Play takes comments only from people who installed the app from there, so only the build for it asks (`canComment` in `src/constants/links.ts`, and `eas.json`).
- Tell the user about an error with `showError` (`src/lib/errors.ts`), never with `Alert.alert` alone.
- Android backs up only the database, and to the cloud only when the screen lock encrypts the copy (`plugins/with-encrypted-backup.js`). That works from Android 9 on (`src/lib/automatic-copy.ts`). Some phones, like Huawei, stop apps in the background and then make no copy, so every text says that Android "can" keep one. The privacy policy says so, so never loosen the rules. Another file with data of the user must be added there on purpose.
- `package.json` builds `expo-camera` from its source (`buildFromSource`), otherwise the document scanner of Google comes back into the app.
- Raise `versionCode` in `app.json` for every new APK. Google Play accepts each number once. The website gives out the file `Pawcountants.apk` from the latest release on GitHub, so a new APK for people also needs a new release.
- The license is GPL-3.0 with the additions in `LICENSE-ADDITIONS.md`. Before you add a package, check that its license fits. After a change of the packages or of the license run `npm run licenses`. It writes `src/constants/licenses.json`, which the app shows. A library that comes only through Gradle goes in `scripts/android-licenses.json` by hand.
- The app was first called Smart Reports. Two hidden places keep `smart-reports` for ever, so that nobody loses expenses: `DATABASE_NAME` and the mark inside a backup (`APP` in `src/db/backup.ts`). In Expo Go the database lies in a folder that all projects share, so only `DATABASE_NAME` decides which data opens, not `slug` or the project id from `eas init`. The installed app has its own folder and starts empty.
- Android knows the app by `android.package` in `app.json`. It never changes, because another id is another app.
- The fox stands for expenses, the kiwi for scanning, the hedgehog for reports.

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo SDK, Expo Services, or React Native API:

1. Run `npx @expo/agent-cli docs:search <query>`.
2. If the CLI can't find docs for this SDK, use the major version of `expo` in `package.json` to fetch `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Expo Services

- Use Expo Build (`eas build`, formerly EAS Build) to build and sign the app in the cloud without local Xcode or Android Studio.
- Use Expo Submit (`eas submit`, formerly EAS Submit) to submit builds to the app stores.
- Use Expo Update (`eas update`, formerly EAS Update) to ship over-the-air updates.

Run EAS CLI as `bunx eas-cli <command>` in Bun projects or `npx eas-cli@latest <command>` otherwise. Use that form wherever the docs show `eas <command>`.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library, run `npx @expo/agent-cli status` to learn whether the app is compatible with Expo Go or needs a development build.
- Install packages with `npx @expo/agent-cli install <package>`, never with npm, yarn, pnpm, or bun add. It resolves SDK-compatible versions.
- Before you declare a task done, run `npx @expo/agent-cli typecheck` and `npx @expo/agent-cli lint`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

No package skills are available.

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->
