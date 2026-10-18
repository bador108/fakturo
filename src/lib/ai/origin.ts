export function isSameOriginRequest(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true // Non-browser clients still need the route's authentication/quota.
  try {
    const supplied = new URL(origin)
    const internal = new URL(req.url)
    // Next may reconstruct req.url with localhost behind the platform proxy. Host
    // is the actual authority the browser requested and cannot be set by browser JS.
    const host = req.headers.get('host') ?? internal.host
    return supplied.host.toLowerCase() === host.toLowerCase() &&
      (supplied.protocol === 'https:' || (process.env.NODE_ENV !== 'production' && supplied.protocol === 'http:')) &&
      supplied.origin === origin
  } catch { return false }
}
