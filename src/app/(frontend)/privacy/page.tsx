import { InformationView, informationMetadata } from '@/components/information-view';

export const dynamic = 'force-static';
export const metadata = informationMetadata('privacy');
export default function PrivacyPage() { return <InformationView info="privacy" />; }
