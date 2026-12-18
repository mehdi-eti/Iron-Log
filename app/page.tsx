import { getBootstrapData } from '@/server/queries';
import { IronLogApp } from '@/components/IronLogApp';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialData = getBootstrapData();
  return <IronLogApp initialData={initialData} />;
}
