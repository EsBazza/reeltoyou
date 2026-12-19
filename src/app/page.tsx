import SendFlow from '@/components/SendFlow';
import { getFeatured } from '@/lib/featured';

export const revalidate = 86400;

export default async function HomePage() {
  return <SendFlow featured={await getFeatured()} />;
}
