'use client';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';

export default function SignOutButton() {
  const router = useRouter();
  const supabase = createClient();
  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push('/'); router.refresh();
  }
  return (
    <button onClick={handleSignOut} className="btn-outline" style={{ fontSize: 13, padding: '8px 18px', borderRadius: 10 }}>
      Sign out
    </button>
  );
}
