/** Where people can write to us. The same address is in the privacy policy on the website. */
export const CONTACT_EMAIL = 'pawcountants@gmail.com';

/** The page of the app in Google Play. It opens in the Google Play app when the phone has one. */
export const REVIEW_URL =
  'https://play.google.com/store/apps/details?id=io.github.stoyankym.pawcountants';

/**
 * Google Play takes a comment only from someone who installed the app from there. So only the
 * build for Google Play asks for one (eas.json), and the file on the website does not.
 */
export const canComment = () => process.env.EXPO_PUBLIC_GOOGLE_PLAY === '1';

export const CODE_URL = 'https://github.com/StoyanKYM/pawcountants';

export const PRIVACY_URLS = {
  en: 'https://stoyankym.github.io/pawcountants-site/en/privacy.html',
  bg: 'https://stoyankym.github.io/pawcountants-site/privacy.html',
};
