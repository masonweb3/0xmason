import { InformationView, informationMetadata } from '@/components/information-view';

export const dynamic = 'force-static';
export const metadata = informationMetadata('contact');
export default function ContactPage() { return <InformationView info="contact" />; }
