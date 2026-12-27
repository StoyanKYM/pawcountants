/**
 * Design tokens. The reasons behind them are in design/design.md. Every screen
 * reads its look from here, so a design change means changing this one file.
 */
export const Colors = {
  light: {
    text: '#2B332E',
    textSecondary: '#5A645D',
    background: '#FDFAF4',
    card: '#FFFFFF',
    /** Thin lines between rows and around cards. */
    border: '#E3E0D6',
    /** Around things you can fill in or choose, so it must be easy to see. */
    fieldBorder: '#87918A',
    primary: '#2F7045',
    onPrimary: '#FFFFFF',
    /** The orange of the fox. For the title of a form, so it never looks like a button. */
    accent: '#B4531B',
    /** Behind the icon of the open tab. */
    highlight: '#CDEBDB',
    danger: '#B3261E',
    /** The mint sky from the logo, top and bottom. */
    sky: ['#D9F2E5', '#9FD6BD'],
    star: 'rgba(255, 255, 255, 0.85)',
  },
  dark: {
    text: '#F1F4EE',
    textSecondary: '#B1BBB3',
    background: '#131A16',
    card: '#1D2620',
    border: '#334038',
    fieldBorder: '#76847B',
    primary: '#8FD0A3',
    onPrimary: '#10251A',
    accent: '#F4A66A',
    highlight: '#2D4B3A',
    danger: '#FF9B91',
    sky: ['#1F3D31', '#2F5C48'],
    star: 'rgba(255, 255, 255, 0.22)',
  },
} as const;

export type Theme = (typeof Colors)[keyof typeof Colors];

/** On Android every weight is its own font, so use these and never fontWeight. */
export const Typography = {
  /** Screen titles and the biggest number on a screen. */
  display: { fontFamily: 'Nunito_800ExtraBold', fontSize: 32, lineHeight: 38 },
  /** A long title next to a mascot. "September" must fit on the narrowest phone. */
  title: { fontFamily: 'Nunito_800ExtraBold', fontSize: 28, lineHeight: 34 },
  heading: { fontFamily: 'Nunito_800ExtraBold', fontSize: 20, lineHeight: 28 },
  body: { fontFamily: 'Nunito_500Medium', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Nunito_700Bold', fontSize: 16, lineHeight: 24 },
  small: { fontFamily: 'Nunito_500Medium', fontSize: 14, lineHeight: 20 },
  smallLabel: { fontFamily: 'Nunito_700Bold', fontSize: 14, lineHeight: 20 },
} as const;

export const Spacing = {
  small: 8,
  medium: 16,
  large: 24,
} as const;

export const Radius = {
  field: 12,
  card: 16,
  /** The page that lies over the sky. */
  sheet: 28,
  /** Fully round: buttons, category options and the open tab. */
  pill: 9999,
} as const;

/** A category stores its position in this list, so the colors can change with the design. */
export const CategoryColors = [
  '#338CED',
  '#E76624',
  '#00A888',
  '#D28E05',
  '#E24D8B',
  '#2E9E44',
  '#8B78EA',
  '#EB6263',
] as const;
