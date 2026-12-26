import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ResourcesCatalogView, resourcesMetadata } from '@/components/resources-view';

type Props = { params: Promise<{ slot: string }> };

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slot } = await params;
  if (slot === 'index') return resourcesMetadata;
  notFound();
}

export default async function CatalogSlotPage({ params }: Props) {
  const { slot } = await params;
  if (slot === 'index') return <ResourcesCatalogView />;
  notFound();
}
