import { type NextRequest, NextResponse } from 'next/server';

const dev = process.env.NODE_ENV === 'development';

/** Only scripts carrying this request's nonce run, so injected markup cannot execute. */
function policy(nonce: string) {
  const idp = process.env.OIDC_ISSUER ? new URL(process.env.OIDC_ISSUER).origin : ''; // signing out redirects a form there
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'", // chart positions are style attributes
    "img-src 'self' data:",
    "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'",
    `form-action 'self' ${idp}`.trim(),
  ].join('; ');
}

// Deep links (an on-call page linking straight to an incident) survive sign-in: without a session
// cookie, go to the login with the path to come back to. This is only a coarse check; the session
// itself is verified on the server for every read and action (lib/auth.ts).
export function proxy(req: NextRequest) {
  if (process.env.OIDC_ISSUER && !req.cookies.has('atalaya_session') && !req.nextUrl.pathname.startsWith('/auth/')) {
    const login = new URL('/auth/login', process.env.CONSOLE_URL ?? req.url);
    login.searchParams.set('returnTo', req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(login);
  }
  const csp = policy(btoa(crypto.randomUUID()));
  const headers = new Headers(req.headers);
  headers.set('content-security-policy', csp); // Next.js reads the nonce from here
  const res = NextResponse.next({ request: { headers } });
  res.headers.set('content-security-policy', csp);
  return res;
}

export const config = { matcher: ['/((?!_next/|icon\\.svg|favicon\\.ico).*)'] };
