import { redirect } from 'next/navigation';
import { sellerRoutes } from '@/lib/routes';

export default function Page() {
  redirect(sellerRoutes.home);
}
