import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

// Force server runtime to use Cairo timezone
process.env.TZ = 'Africa/Cairo';

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Routes are case-sensitive, and the SMC course page is advertised with
  // capitals. Anyone who types it in lower case lands on the same page
  // rather than a 404. These run before the locale middleware.
  async redirects() {
    return [
      { source: "/smc", destination: "/SMC", permanent: false },
      { source: "/:locale(en|ar)/smc", destination: "/:locale/SMC", permanent: false },
    ]
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 828, 1080, 1200],
    imageSizes: [256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "**.supabase.in",
      },
    ],
  },
}

export default withNextIntl(nextConfig);