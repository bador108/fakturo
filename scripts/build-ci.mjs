// Compile with inert placeholders. CI never needs production secrets or provider calls.
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const child = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'build'], {
  stdio: 'inherit', windowsHide: true,
  env: {
    ...process.env,
    NEXT_TELEMETRY_DISABLED: '1', FAKTIK_INDEX_ON_BUILD: '0',
    NEXT_PUBLIC_APP_URL: 'https://fakturo-ci.example',
    NEXT_PUBLIC_SUPABASE_URL: 'https://fakturo-ci.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'ci-placeholder', SUPABASE_SERVICE_ROLE_KEY: 'ci-placeholder',
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_ZmFrdHVyby1jaS5jbGVyay5hY2NvdW50cy5kZXYk',
    CLERK_SECRET_KEY: 'sk_test_ci_placeholder', STRIPE_SECRET_KEY: 'sk_test_ci_placeholder',
    STRIPE_WEBHOOK_SECRET: 'whsec_ci_placeholder', RESEND_API_KEY: 're_ci_placeholder',
  },
})
child.on('error', error => { console.error(error.message); process.exitCode = 1 })
child.on('exit', code => { process.exitCode = code ?? 1 })
