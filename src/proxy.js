import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

const localize = createMiddleware(routing);

export default function proxy(request) {
  const response = localize(request);
  if (process.env.NODE_ENV === "development") {
    // NextURL normalizes 127.0.0.1 to localhost. A dev server bound to the IP
    // treats that rewrite as external and redirects /en/... back to /....
    const rewrite = response.headers.get("x-middleware-rewrite");
    const origin = new URL(request.url);
    if (rewrite && origin.hostname === "127.0.0.1") {
      const destination = new URL(rewrite);
      if (destination.hostname === "localhost" && destination.port === origin.port) {
        destination.hostname = origin.hostname;
        response.headers.set("x-middleware-rewrite", destination.href);
      }
    }
  }
  return response;
}

export const config = {
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
