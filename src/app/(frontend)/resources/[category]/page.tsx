import type { Metadata } from 'next';
import { CategoryDirectoryView, categoryMetadata } from '@/components/category-view';

type Props = { params: Promise<{ category: string }> };

export const revalidate = 604800;

// Empty params register on-demand ISR without querying Postgres during `next build`.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  return categoryMetadata(category);
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  return <CategoryDirectoryView slug={category} />;
}
