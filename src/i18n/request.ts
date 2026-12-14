import type { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from '@/lib/site';

// next-intl loads this module from its server entry. A type-only import keeps
// the config factory available during Vite's development module initialization.
const requestConfig: Parameters<typeof getRequestConfig>[0] = async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
};

export default requestConfig;
