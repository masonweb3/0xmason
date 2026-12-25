import NextLink from 'next/link';
import type { ComponentProps } from 'react';

// Disable automatic viewport RSC prefetching by default so headless crawlers (Google WRS)
// and multi-link directory pages do not fire dozens of `?_rsc=` requests per page view.
export function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
