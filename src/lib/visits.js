// Counts visits with Vercel Web Analytics: no cookies, only on the live site.
// Everything after # is cut off first, because login links from emails carry a private key there.
export function countVisits() {
  if (!import.meta.env.PROD || window.location.hostname === 'localhost') return;
  window.va = window.va || ((...sent) => { (window.vaq = window.vaq || []).push(sent); });
  window.va('beforeSend', (event) => ({ ...event, url: event.url.split('#')[0] }));
  document.head.append(Object.assign(document.createElement('script'), { src: '/_vercel/insights/script.js', defer: true }));
}
