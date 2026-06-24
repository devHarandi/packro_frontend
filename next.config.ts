const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  runtimeCaching: [
    {
      urlPattern: ({ request }: { request: Request }) =>
        request.destination === "document" || request.destination === "script",
      handler: "NetworkFirst",
      options: {
        cacheName: "pages",
        expiration: {
          maxAgeSeconds: 24 * 60 * 60,
          maxEntries: 50,
        },
      },
    },
    {
      urlPattern: ({ request }: { request: Request }) =>
        ["image", "style", "font"].includes(request.destination),
      handler: "StaleWhileRevalidate",
      options: {
        cacheName: "static-assets",
        expiration: {
          maxAgeSeconds: 7 * 24 * 60 * 60,
          maxEntries: 200,
        },
      },
    },
    {
      urlPattern: ({ url }: { url: URL }) => url.pathname.startsWith("/api/"),
      handler: "NetworkOnly",
      options: {
        cacheName: "api",
      },
    },
  ],
  publicExcludes: ["!manifest.json", "!service-worker.js"],
  buildExcludes: [],
});

module.exports = withPWA({
  images: { unoptimized: true },
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
      {
        source: "/_next/static/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
});