import createMiddleware from "next-intl/middleware";
import { defaultLocale, locales } from "@/lib/site";

export default createMiddleware({
  locales: [...locales],
  defaultLocale,
  // Each localized page emits alternates for the canonical production origin.
  alternateLinks: false,
});

export const config = {
  matcher: ["/", "/(zh|en)/:path*"],
};
