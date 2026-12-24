import Script from "next/script";

/**
 * Vercel Web Analytics без отдельной библиотеки. Счётчик включается в панели Vercel (Analytics → Enable).
 * Адреса кабинета, админки и входа не отправляются.
 */
const init = `window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};
window.va('beforeSend',function(e){return /\\/(admin|account|auth|login)(\\/|\\?|$)/.test(e.url)?null:e});`;

export function WebAnalytics() {
  if (process.env.VERCEL_ENV !== "production") return null;
  return (
    <>
      <Script id="va-init" strategy="afterInteractive">{init}</Script>
      <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
    </>
  );
}
