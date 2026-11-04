import path from 'node:path'
import { HTML_LIMITED_BOT_UA_RE } from 'next/dist/shared/lib/router/utils/html-bots.js'
import { blogRouteSlugs } from './scripts/blog-route-manifest.mjs'

// Totéž, co dělá plugin next-intl pro webpack (alias na src/i18n/request.ts). Plugin sám nepoužíváme:
// natahuje @swc/core kvůli extrakci zpráv, kterou nepotřebujeme, a zbytečně prodlužuje build.
const withNextIntl = config => ({
  ...config,
  webpack(webpackConfig, options) {
    webpackConfig.resolve.alias['next-intl/config'] = path.resolve('./src/i18n/request.ts')
    return typeof config.webpack === 'function' ? config.webpack(webpackConfig, options) : webpackConfig
  },
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Keep crawler metadata in the initial head, including Google's smartphone bot.
  // Preserve Next's defaults and keep metadata streaming for ordinary browsers.
  htmlLimitedBots: new RegExp(`(?:${HTML_LIMITED_BOT_UA_RE.source})|Googlebot|SeznamBot|Fakturo-IndexNow-Preflight`, HTML_LIMITED_BOT_UA_RE.flags),
  webpack(config, { webpack }) {
    config.plugins.push(new webpack.DefinePlugin({ __FAKTURO_BLOG_SLUGS__: JSON.stringify(blogRouteSlugs) }))
    return config
  },
  images: {
    // Screenshoty se mění zřídka; výchozí TTL 60 s by je zbytečně znovu optimalizovalo.
    minimumCacheTTL: 60 * 60 * 24,
  },
  // @sparticuz/chromium má binárku (bin/) vedle JS kódu — když ho Next.js webpackem
  // přebalí, cesta k binárce se rozbije. Musí zůstat jako normální require z node_modules.
  serverExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
  // Zajistí, že TTF fonty (embedované do HTML pro PDF) se zabalí do serverless
  // funkcí, i když se čtou dynamicky přes fs/path.join.
  // 'serverExternalPackages' samo o sobě neřeší, že Next.js do serverless bundlu
  // netahá binárku Chromia (bin/) — musí se přidat explicitně, jinak
  // chromium.executablePath() spadne s "input directory does not exist".
  outputFileTracingIncludes: {
    '/api/assistant/diagnostics': ['./tests/fixtures/nvidia-document.png'],
    '/api/assistant/execute': ['./src/fonts/**/*', './node_modules/@sparticuz/chromium/bin/**/*'],
    '/**/settings/ai': ['./.faktik-index/**/*.json.gz'],
    '/api/assistant/chat': ['./.faktik-index/**/*.json.gz'],
    '/api/pdf/**/*': ['./src/fonts/**/*', './node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/invoices/*/send': ['./src/fonts/**/*', './node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/cron/email-delivery': ['./src/fonts/**/*', './node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/cron/recurring': ['./src/fonts/**/*', './node_modules/@sparticuz/chromium/bin/**/*'],
    '/api/admin/send-reminders': ['./src/fonts/**/*', './node_modules/@sparticuz/chromium/bin/**/*'],
  },
  // The Windows installer is hosted separately in production, not inside a
  // serverless function. Local download routes can stream a local build.
  outputFileTracingExcludes: {
    '/api/desktop/*': ['./desktop/release/**/*', './desktop/node_modules/**/*'],
  },
  async redirects() {
    const destinations = {
      'faktura-online': 'faktura-online-zdarma',
      'online-fakturace': 'faktury-online',
      'generator-faktur': 'faktura-online-zdarma',
    }

    return Object.entries(destinations).flatMap(([source, destination]) => [
      { source: `/${source}`, destination: `/${destination}`, statusCode: 301 },
      { source: `/cs/${source}`, destination: `/${destination}`, statusCode: 301 },
      { source: `/:locale(en|de|fr|es|it|pl|nl|pt|sk)/${source}`, destination: `/en/${destination}`, statusCode: 301 },
    ])
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // Observation only. Inventory legitimate Next/Clerk/Google/Stripe inline
          // and external resources before introducing nonces and enforcement.
          // No report collector: CSP reports can contain invoice URLs and tokens.
          { key: 'Content-Security-Policy-Report-Only', value: "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'" },
        ],
      },
      {
        // Service worker se nesmí držet v cache, jinak by se nové verze appky k lidem dostávaly pozdě.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        ],
      },
    ]
  },
};

export default withNextIntl(nextConfig);
