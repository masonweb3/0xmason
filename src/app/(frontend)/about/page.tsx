import { InformationView, informationMetadata } from '@/components/information-view';

export const dynamic = 'force-static';
export const metadata = informationMetadata('about');
export default function AboutPage() { return <InformationView info="about" />; }
