import { redirect } from 'next/navigation';
import { getCurrentAdminSession } from '@/server/auth/session';

export default async function HomePage() {
  const session = await getCurrentAdminSession();
  if (session) {
    redirect('/overview');
  }
  redirect('/login');
}
