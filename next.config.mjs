import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.js");

const nextConfig = {
  distDir: process.env.AUTH_VERIFY_DIST_DIR === "1" ? ".next-auth-verify" : ".next",
  // Keep the dev server's loopback address available to the locale proxy.
  skipProxyUrlNormalize: process.env.NODE_ENV === "development",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
