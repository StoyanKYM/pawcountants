/** Everything that XML does not allow, like invisible control characters or half an emoji. */
const FORBIDDEN = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu;

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};

/** Makes the text of the user safe inside HTML and XML. */
export function escapeMarkup(text: string) {
  return text.replace(FORBIDDEN, '').replace(/[&<>"]/g, (character) => ENTITIES[character]);
}

/** The color behind a total, from the user's own Word files. Without the "#", as Word wants it. */
export const TOTAL_COLOR = 'DB60D6';
