import type { Metadata } from 'next';
import { Dashboard } from '@/features/staff/Dashboard';

export const metadata: Metadata = { title: 'ትሰማ · ባለሙያ' };

export default function StaffPage() {
  return <Dashboard />;
}
