import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HomeView, homeMetadata } from '@/components/home-view';

type Props = { params: Promise<{ home?: string[] }> };

export const revalidate = 3600;

// Empty params register `/` for on-demand ISR without querying Postgres during `next build`,
// giving Googlebot durable global ISR caching, ETag headers, and 304 Not Modified responses.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { home } = await params;
  if (!home?.length) return homeMetadata;
  notFound();
}

export default async function RootHomePage({ params }: Props) {
  const { home } = await params;
  if (!home?.length) return <HomeView />;
  notFound();
}
