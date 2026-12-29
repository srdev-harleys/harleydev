import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { NextConfig } from 'next';

// Odoos the GRN web app (public/app, built by scripts/build-grn-web.sh) talks to: production at
// /odoo, and each config.json environment with a "grn" key at /odoo/<key> (the app's picker reads
// the same list), so a changed Odoo.sh test URL is updated in config.json only.
const production = (process.env.GRN_ODOO_URL || 'https://harleys.odoo.com').replace(/\/+$/, '');
const environments: { grn?: string; url: string; serves?: string[] }[] =
  JSON.parse(readFileSync(join(process.cwd(), 'public/config.json'), 'utf8')).brand.environments;
// Odoo the Projects web app (public/projects, built by scripts/build-projects-web.sh) talks to at /pm: the
// config.json environment that "serves" projects (PM_ODOO_URL only when none does).
const projectsEnv = environments.find((env) => env.serves?.includes('projects'));
const projectsOdoo = projectsEnv ? new URL(projectsEnv.url).origin : (process.env.PM_ODOO_URL || '').replace(/\/+$/, '');

// The launcher and docs are plain static files under public/, served as they were before
// Next.js; these rewrites only give the HTML pages their clean URLs. The customers' ordering site
// is its own project (harleys_custom_orders).
const nextConfig: NextConfig = {
  devIndicators: false, // no Next.js badge on the pages while testing
  // The GRN web app is served by each Odoo at /harleys/app/ (7.0 on): the old /app link and its installed
  // shortcuts go to production's, and the app reads config.json's environments from here for its picker.
  async redirects() {
    return [{ source: '/app/:path*', destination: `${production}/harleys/app/`, permanent: false }];
  },
  async headers() {
    return [{ source: '/config.json', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }];
  },
  async rewrites() {
    return [
      { source: '/', destination: '/index.html' },
      { source: '/updates', destination: '/updates.html' },
      { source: '/audit', destination: '/audit.html' },
      { source: '/projects', destination: '/projects/index.html' },
      { source: '/projects/', destination: '/projects/index.html' },
      // Projects app: every Odoo route it calls (/web/..., /mail/...), so the session cookie is this site's own.
      ...(projectsOdoo ? [
        { source: '/pm/:path*', destination: `${projectsOdoo}/:path*` },
        // Odoo's /web/login redirects to itself without the /pm prefix (the app's form sign-in fallback).
        { source: '/web/login', destination: `${projectsOdoo}/web/login` },
      ] : []),
      // The app's API only, on this site's own origin: no CORS, and Odoo needs no change.
      { source: '/odoo/harleys/mobile/:path*', destination: `${production}/harleys/mobile/:path*` },
      ...environments
        .filter((env) => env.grn)
        .map((env) => ({
          source: `/odoo/${env.grn}/harleys/mobile/:path*`,
          destination: `${new URL(env.url).origin}/harleys/mobile/:path*`,
        })),
    ];
  },
};

export default nextConfig;
