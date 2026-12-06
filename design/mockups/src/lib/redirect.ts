// Same-site check for the sign-in `redirect` search param (see auth.md → "Protecting routes").
// "Starts with /" is not enough: browsers treat //evil.com and /\evil.com as other sites.

const SAME_SITE_PATH = /^\/(?![/\\])/

/** Returns a safe in-app path to go to after sign-in, or `fallback`. */
export function safeRedirect(value: string | undefined, origin: string, fallback = '/dashboard'): string {
  if (!value || !SAME_SITE_PATH.test(value)) return fallback
  try {
    const url = new URL(value, origin)
    if (url.origin !== new URL(origin).origin) return fallback
    return url.pathname + url.search + url.hash
  } catch {
    return fallback
  }
}
