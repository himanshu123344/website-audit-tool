import Link from 'next/link';
import { createClient } from '@/lib/supabase-server';
import { Service } from '@/lib/types';

const SERVICE_ICONS: Record<string, string> = {
  Hair: '✂️', Skin: '✨', Nails: '💅', Wellness: '🌿',
};
const PILL_CLASS: Record<string, string> = {
  Hair: 'pill-purple', Skin: 'pill-pink', Nails: 'pill-lime', Wellness: 'pill-purple',
};

export default async function HomePage() {
  const supabase = createClient();
  const { data: services } = await supabase.from('services').select('*').eq('active', true).order('price');

  return (
    <div>
      {/* HERO */}
      <section style={{ padding: '80px 0 60px', textAlign: 'center', position: 'relative' }}>
        {/* Glow blobs */}
        <div style={{ position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)', width: 600, height: 400, background: 'radial-gradient(ellipse, rgba(124,58,237,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
        
        <span className="pill pill-purple" style={{ marginBottom: 20, display: 'inline-block' }}>✦ Now accepting new clients</span>
        
        <h1 style={{ fontSize: 'clamp(42px, 7vw, 80px)', fontWeight: 900, lineHeight: 1.05, letterSpacing: '-0.03em', margin: '0 0 20px' }}>
          Look good,<br />
          <span className="grad-text">feel amazing.</span>
        </h1>
        
        <p style={{ fontSize: 18, color: '#888', maxWidth: 480, margin: '0 auto 36px', lineHeight: 1.7 }}>
          Book hair, skin, nails & wellness in seconds — real-time availability, zero waiting.
        </p>
        
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/book" className="btn-primary" style={{ fontSize: 16, padding: '16px 36px' }}>
            Book appointment →
          </Link>
          <Link href="/login" className="btn-outline" style={{ fontSize: 16, padding: '16px 36px' }}>
            Sign in
          </Link>
        </div>

        {/* Stats */}
        <div style={{ display: 'flex', gap: 32, justifyContent: 'center', marginTop: 56, flexWrap: 'wrap' }}>
          {[['12+', 'Expert stylists'], ['4', 'Service types'], ['2 days', 'Avg wait time']].map(([val, label]) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 28, fontWeight: 900, margin: 0, background: 'linear-gradient(135deg,#7C3AED,#EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>{val}</p>
              <p style={{ fontSize: 13, color: '#666', margin: '4px 0 0' }}>{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SERVICES */}
      <section style={{ padding: '60px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
          <h2 style={{ fontSize: 28, fontWeight: 800, margin: 0 }}>Our services</h2>
          <Link href="/book" className="btn-outline" style={{ fontSize: 13, padding: '8px 18px', borderRadius: 10 }}>View all →</Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {(services as Service[] | null)?.map((s) => (
            <Link href="/book" key={s.id} style={{ textDecoration: 'none' }}>
              <div className="grad-card" style={{ padding: '24px 20px', height: '100%' }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>{SERVICE_ICONS[s.category || ''] || '💆'}</div>
                <span className={`pill ${PILL_CLASS[s.category || ''] || 'pill-purple'}`} style={{ marginBottom: 10 }}>{s.category}</span>
                <p style={{ fontWeight: 700, fontSize: 16, margin: '10px 0 4px', color: '#fff' }}>{s.name}</p>
                <p style={{ color: '#888', fontSize: 13, margin: '0 0 12px' }}>{s.duration_minutes} min</p>
                <p style={{ fontWeight: 800, fontSize: 20, margin: 0, background: 'linear-gradient(135deg,#7C3AED,#EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>₹{s.price}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* WHY US */}
      <section style={{ padding: '60px 0' }}>
        <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 28 }}>Why book with us?</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {[
            { icon: '⚡', title: 'Instant booking', desc: 'Real-time slots — no calls, no waiting for confirmation' },
            { icon: '📅', title: 'Easy scheduling', desc: 'Pick your stylist, date and time in under 60 seconds' },
            { icon: '🎯', title: 'Expert team', desc: 'Certified professionals for every service we offer' },
            { icon: '💳', title: 'Pay at studio', desc: 'Book online, pay when you arrive. No upfront charges' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="grad-card" style={{ padding: '24px 20px' }}>
              <div style={{ fontSize: 28, marginBottom: 12 }}>{icon}</div>
              <p style={{ fontWeight: 700, fontSize: 15, margin: '0 0 8px', color: '#fff' }}>{title}</p>
              <p style={{ color: '#888', fontSize: 13, margin: 0, lineHeight: 1.6 }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA BANNER */}
      <section style={{ margin: '40px 0 80px', background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(236,72,153,0.3))', border: '1px solid rgba(124,58,237,0.4)', borderRadius: 20, padding: '48px 40px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 32, fontWeight: 900, margin: '0 0 12px' }}>Ready for your glow-up?</h2>
        <p style={{ color: '#aaa', marginBottom: 28 }}>Book your slot now — spots fill up fast.</p>
        <Link href="/book" className="btn-primary" style={{ fontSize: 16, padding: '16px 40px' }}>Book now →</Link>
      </section>
    </div>
  );
}
