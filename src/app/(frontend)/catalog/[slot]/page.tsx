import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { HomeView, homeMetadata } from '@/components/home-view';
import { ResourcesCatalogView, resourcesMetadata } from '@/components/resources-view';

type Props = { params: Promise<{ slot: string }> };

export const revalidate = 604800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slot } = await params;
  if (slot === 'home') return homeMetadata;
  if (slot === 'index') return resourcesMetadata;
  notFound();
}

export default async function CatalogSlotPage({ params }: Props) {
  const { slot } = await params;
  if (slot === 'home') return <HomeView />;
  if (slot === 'index') return <ResourcesCatalogView />;
  notFound();
}
