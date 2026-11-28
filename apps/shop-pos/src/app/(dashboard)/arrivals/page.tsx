import { redirect } from 'next/navigation';

export default function ArrivalsPage() {
  redirect('/stock?tab=arrivals');
}
