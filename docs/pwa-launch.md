# PWA launch screen

Installed Fakturo uses a cream (`#fffcf6`) background and the approved animated
intro: three F strokes assemble, a mint glint passes over the mark, and the
Fakturo name appears. There are no visible loading dots or loading text. The
tagline is translated into all ten supported languages. The ordinary browser
does not get an initial cover.

`PwaLaunchScreen` renders in the initial HTML, with critical CSS in the document
head. The outer `[locale]/loading.tsx` boundary also covers the asynchronous
dashboard layout while account data loads, displaying a static assembled brand
so that route changes do not replay the intro. The SVG paths are embedded in the
initial HTML and shared with the native-image generator via `intro-mark.json`.

The intro plays once on a 2.4-second CSS timeline. Once the shell is ready, it
fades out after at least 1.5 seconds of actual animation; time is measured from
the CSS animation, not from the navigation's server/network wait. Slow loading
keeps the final assembled logo visible without looping. The cover never
intercepts input. Independent 7.5-second JavaScript and 8-second CSS timeouts dismiss it if
initialization fails; the underlying page remains responsible for its own
loading or error state. Reduced motion shows the static final brand without the
minimum animation hold. Loading announcements remain available to screen readers.

iOS displays a **static** system launch image before the document can run. The
`startupImages` metadata catalog supplies matching portrait and landscape PNGs
for common iPhone/iPad screen sizes, showing the same assembled F and wordmark.
Android uses the existing manifest background
and app icons. The animation starts once the document paints, not inside the
operating system's launch screen. Existing installed apps may need to refresh
their cached metadata; verify a cold launch on a real device after deployment.

Regenerate native images and their metadata catalog from the repository root:

```sh
node scripts/generate-pwa-splash.mjs
```

The generator uses existing `puppeteer-core`, a local Chromium installation
(`CHROME_EXECUTABLE_PATH` can override it), or the existing Sparticuz Chromium
fallback. It adds no dependencies. Authenticated pages are still never cached by
the service worker.

Validation: check an installed-mode cold launch, slow server loading, dismissal
on readiness, ordinary browser visibility, and reduced motion. Local browser
emulation verifies the document; native iOS launch images must also be checked on
an installed iPhone/iPad.
