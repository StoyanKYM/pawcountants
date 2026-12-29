# Pawcountants design

An original look, built from the app's own logo and mascots. Nothing here is
taken from another product. `src/constants/theme.ts` holds the same values in code.

## Idea

Expenses are dull, so three small accountants keep you company. They live under
the mint sky from the logo. Everything you read or tap lies on a calm cream page.

| Mascot | Job | Where |
| --- | --- | --- |
| Fox, with a calculator and a receipt | Expenses | Home |
| Kiwi, with a phone | Scanning | Scan |
| Hedgehog, with folders | Reports | Reports |

A new user meets all three together, on the first welcome screen. The hedgehog, who keeps the
folders, explains the backup on the second one.

## Colors

All text has a contrast of at least 4.5 to 1, and field borders at least 3 to 1.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#FDFAF4` | `#131A16` | The page. Cream from the logo |
| `card` | `#FFFFFF` | `#1D2620` | Cards, fields, dialogs, tab bar |
| `text` | `#2B332E` | `#F1F4EE` | Text |
| `textSecondary` | `#5A645D` | `#B1BBB3` | Hints and details |
| `primary` | `#2F7045` | `#8FD0A3` | The main button and the selected option |
| `accent` | `#B4531B` | `#F4A66A` | The title of a form and the frame around Save. The orange of the fox |
| `highlight` | `#CDEBDB` | `#2D4B3A` | The open tab |
| `border` | `#E3E0D6` | `#334038` | Lines between rows, card edges |
| `fieldBorder` | `#87918A` | `#76847B` | Fields and options |
| `danger` | `#B3261E` | `#FF9B91` | Errors and deleting |
| `sky` | `#D9F2E5` to `#9FD6BD` | `#1F3D31` to `#2F5C48` | Behind the mascots only |

## Type

**Nunito**, rounded like the letters in the logo. It includes Cyrillic and is free
under the SIL Open Font License.

| Token | Size | Weight | Use |
| --- | --- | --- | --- |
| `display` | 32 | 800 | Screen titles |
| `title` | 28 | 800 | The title of a report, next to the mascot |
| `heading` | 20 | 800 | Titles of cards, lists and dialogs |
| `label` | 16 | 700 | Buttons, names, amounts |
| `body` | 16 | 500 | Running text |
| `smallLabel` | 14 | 700 | Field labels |
| `small` | 14 | 500 | Details |

## Shape and space

- Corners: fields 12, cards 16, the page over the sky 28. Buttons and options are fully round.
- Space: 8, 16 or 24.
- No shadows. A thin line or a change of color separates things.
- Everything you tap is at least 48 high.

## Rules

- One main (filled) button on a screen. An action next to it is a round button with an edge and an icon.
- One mascot on a screen, and only on the sky. Never on forms or in errors. Only the first
  welcome screen has all three.
- The pictures, with the words on them, are the same in every language.
- Save in a form has an orange frame. The selected options below it are green too, so without the
  frame it is easy to miss. No other button has one.
- A title never stands between two buttons, or it looks like a button itself.
- The user chooses light, dark or the phone's own theme in Settings. Every screen must work in both.
- Red is only for errors and deleting. A Delete button has a red edge, is never filled, stands
  apart from the rest and always asks before it deletes.
- Savings are never added to spending. They have their own total and their own list.
- The camera is on only while the user needs it. Around the frame the picture is darker, so the
  frame shows on white paper too.
- Before everything is replaced, like when a backup is restored, a dialog says what goes and what comes.
- When something will happen by itself, the form says what and when before the user saves it.
- A split expense stays one row with the whole amount, like the receipt on paper. Only the totals
  by category count its parts apart.
- A shared file follows the user's own Word files, not the look of the app: plain Arial, savings
  first, a line for each expense, purple totals, a summary at the end.
- A report says when its month or year is not over yet, before anyone compares it.
- Bars on one screen share one scale, so they can be compared.
- Color never carries the meaning alone. A category always shows its name too.
- The full logo appears in Settings. The phone icon uses only its receipt mark.
