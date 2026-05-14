import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const pkg = JSON.parse(
  readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'package.json'), 'utf8'),
)

/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  // Expose the build version + commit SHA to the client so the sidebar
  // can show a tag that updates on every push. Bump package.json
  // version manually when you want a new tag (0.3 → 0.4 etc.); the SHA
  // changes automatically per deploy.
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
    NEXT_PUBLIC_BUILD_SHA: (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').substring(0, 7),
  },
};

export default nextConfig;
