import { NextResponse, type NextRequest } from 'next/server';

import site from './public/config.json';

// The GRN web app's calls to /odoo/<grn>/harleys/mobile/... are forwarded to that environment's Odoo by
// next.config.ts. An Odoo serving several databases (the inhouse Dev server, behind ngrok) needs to be told
// which one: config.json's "db" on the environment, sent as X-Odoo-Database. ngrok's free tunnel otherwise
// answers browsers with its warning page instead of the API.
const databases = new Map(
  (site.brand.environments as { grn?: string; db?: string }[])
    .filter((env) => env.grn && env.db)
    .map((env) => [env.grn, env.db as string]),
);

export function proxy(request: NextRequest) {
  const db = databases.get(request.nextUrl.pathname.split('/')[2]);
  if (!db) return NextResponse.next();
  const headers = new Headers(request.headers);
  headers.set('X-Odoo-Database', db);
  headers.set('ngrok-skip-browser-warning', '1');
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: '/odoo/:grn/harleys/mobile/:path*' };
