import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Keep Next inside this app even when a parent project has its own lockfile.
  turbopack: { root: __dirname },
  devIndicators: false,
}

export default nextConfig
