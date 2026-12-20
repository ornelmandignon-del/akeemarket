export const GOOGLE_TRANSLATE_SOURCE = "fr";

/** Set (or clear, for French) the googtrans cookie that Google Translate reads. */
export function applyGoogleTranslateCookie(locale: string) {
  if (locale === GOOGLE_TRANSLATE_SOURCE) {
    clearGoogleTranslateCookie();
    return;
  }
  const value = `/${GOOGLE_TRANSLATE_SOURCE}/${locale}`;
  const host = window.location.hostname;
  document.cookie = `googtrans=${value}; path=/`;
  // Some browsers keep a separate cookie for the domain (".example.com").
  document.cookie = `googtrans=${value}; path=/; domain=${host}`;
  document.cookie = `googtrans=${value}; path=/; domain=.${host}`;
}

export function clearGoogleTranslateCookie() {
  const host = window.location.hostname;
  const past = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  document.cookie = `googtrans=; ${past}; path=/`;
  document.cookie = `googtrans=; ${past}; path=/; domain=${host}`;
  document.cookie = `googtrans=; ${past}; path=/; domain=.${host}`;
}
