import { Redirect } from 'expo-router';

/** Comes when a link asks for a screen that the app does not have, and opens Home instead. */
export default function NotFound() {
  return <Redirect href="/" />;
}
