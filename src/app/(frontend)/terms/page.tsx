import { InformationView, informationMetadata } from '@/components/information-view';

export const dynamic = 'force-static';
export const metadata = informationMetadata('terms');
export default function TermsPage() { return <InformationView info="terms" />; }
