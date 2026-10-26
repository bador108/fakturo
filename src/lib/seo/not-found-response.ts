import { loadMessages } from '@/i18n/messages'
import { DEFAULT_LOCALE, isLocale } from '@/lib/countries'
import { escapeHtml as esc } from '@/lib/utils'

// This response deliberately has no providers, account data or application
// scripts. It also handles machine paths that bypass locale middleware.
export async function notFoundResponse(requestedLocale: string, head = false): Promise<Response> {
  const locale = isLocale(requestedLocale) ? requestedLocale : DEFAULT_LOCALE
  const { notFound: text } = await loadMessages(locale)
  const prefix = locale === DEFAULT_LOCALE ? '' : `/${locale}`
  const home = prefix || '/'
  const links = [
    ['/funkce', text.features], ['/cenik', text.pricing],
    ['/pravidelne-fakturace', text.recurring], ['/kontakt', text.contact],
  ]

  const html = `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(text.metaTitle)}</title>
<link rel="icon" href="/icon.png" type="image/png">
<style>
*{box-sizing:border-box}body{margin:0;color:#0c0c0e;background:#fff;font-family:-apple-system,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
header,main,footer{max-width:1180px;margin:0 auto;padding:28px 32px}header a{font-size:18px;letter-spacing:.05em;font-weight:700;text-decoration:none;color:#0c0c0e}
main{padding-top:64px;padding-bottom:88px;background:radial-gradient(ellipse at top left,#f0fdf4,transparent 65%)}section{max-width:640px}
.kicker{font-size:12px;letter-spacing:.1em;font-weight:600;text-transform:uppercase;color:#15803d}.code{font-size:clamp(6rem,18vw,13rem);line-height:.9;letter-spacing:-.05em;font-weight:700;color:#15803d;margin:20px 0 12px}
h1{font-size:clamp(2rem,4.5vw,3.25rem);font-weight:600;letter-spacing:-.04em;line-height:1.1;margin:0 0 20px}.description{font-size:18px;line-height:1.65;color:#6b7280;margin:0 0 32px}
.actions{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:48px}.actions a{display:inline-block;border:1px solid #ececef;border-radius:10px;padding:13px 22px;text-decoration:none;color:#1f1f23;font-weight:600}.actions .primary{background:#15803d;color:#fff;border-color:#15803d}
nav{border-top:1px solid #ececef;padding-top:24px}nav p{font-size:13px;font-weight:600;color:#6b7280}nav div{display:flex;flex-wrap:wrap;gap:12px 24px}nav a,footer a{color:#1f1f23;text-underline-offset:4px;line-height:1.5}a:focus-visible{outline:3px solid #15803d;outline-offset:5px}footer{border-top:1px solid #ececef;font-size:14px}
@media(max-width:480px){header,main,footer{padding-left:24px;padding-right:24px}main{padding-top:32px}.actions{flex-direction:column;align-items:flex-start}}
</style>
</head>
<body>
<header><a href="${home}">FAKTURO</a></header>
<main><section>
<p class="kicker">${esc(text.kicker)}</p>
<div class="code" aria-hidden="true">404</div>
<h1>${esc(text.title)}</h1>
<p class="description">${esc(text.text)}</p>
<div class="actions"><a class="primary" href="${home}">${esc(text.home)}</a><a href="${prefix}/dashboard">${esc(text.app)}</a></div>
<nav aria-label="${esc(text.maybe)}"><p>${esc(text.maybe)}</p><div>${links.map(([path, label]) => `<a href="${prefix}${path}">${esc(label)}</a>`).join('')}</div></nav>
</section></main>
<footer><a href="${home}">fakturo.online</a></footer>
</body>
</html>`

  return new Response(head ? null : html, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Language': locale,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
