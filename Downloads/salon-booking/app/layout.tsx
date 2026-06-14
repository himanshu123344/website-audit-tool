import './globals.css';
import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';

export const metadata = {
  title: 'GlowUp Studio — Hair, Skin & Nails',
  description: 'Book your next appointment in seconds. Hair, skin, nails & wellness.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <html lang="en">
      <body>
        <header style={{
          borderBottom: '1px solid #1f1f1f',
          background: 'rgba(15,15,15,0.85)',
          backdropFilter: 'blur(12px)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}>
          <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Link href="/" style={{ textDecoration: 'none' }}>
              <span style={{ fontWeight: 900, fontSize: 22, background: 'linear-gradient(135deg,#7C3AED,#EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                GlowUp Studio
              </span>
            </Link>
            <nav style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <Link href="/book" className="btn-primary" style={{ padding: '8px 20px', fontSize: 14, borderRadius: 10 }}>Book now</Link>
              {user ? (
                <Link href="/account" className="btn-outline" style={{ padding: '8px 20px', fontSize: 14, borderRadius: 10 }}>My bookings</Link>
              ) : (
                <Link href="/login" className="btn-outline" style={{ padding: '8px 20px', fontSize: 14, borderRadius: 10 }}>Sign in</Link>
              )}
            </nav>
          </div>
        </header>

        <main style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          {children}
        </main>

        <footer style={{ borderTop: '1px solid #1f1f1f', marginTop: 80, padding: '32px 24px', textAlign: 'center', color: '#555', fontSize: 13 }}>
          © {new Date().getFullYear()} GlowUp Studio. All rights reserved.
        </footer>
      </body>
    </html>
  );
}
