# PWA launch screen

Installed Fakturo uses a cream (`#fffcf6`) launch background, the existing F icon,
and an animated loading indicator. The ordinary browser does not get an initial
cover. Text comes from `common.loading` in the active locale.

`PwaLaunchScreen` renders in the initial HTML, with critical CSS in the document
head. The outer `[locale]/loading.tsx` boundary also covers the asynchronous
dashboard layout while account data loads. Once that boundary finishes and the
client hydrates, the cover fades out. It does not intercept input. JavaScript and
CSS timeouts dismiss it if initialization fails; the underlying page remains
responsible for its own loading or error state. Reduced-motion settings disable
the logo and dot animations.

iOS displays a **static** system launch image before the document can run. The
`startupImages` metadata catalog supplies matching portrait and landscape PNGs
for common iPhone/iPad screen sizes. Android uses the existing manifest background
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
