import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { Booking } from '@/lib/types';
import SignOutButton from './SignOutButton';

export default async function AccountPage({ searchParams }: { searchParams: { [key: string]: string | undefined } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  const { data: bookings } = await supabase.from('bookings').select('*, service:services(*), staff:staff(*)').eq('client_id', user.id).order('start_time', { ascending: false });

  const now = new Date();
  const upcoming = (bookings as Booking[] | null)?.filter(b => new Date(b.start_time) >= now && b.status !== 'cancelled') || [];
  const past = (bookings as Booking[] | null)?.filter(b => new Date(b.start_time) < now || b.status === 'cancelled') || [];

  return (
    <div style={{ paddingTop: 48, paddingBottom: 80, maxWidth: 720, margin: '0 auto' }}>
      {searchParams.booking === 'success' && (
        <div style={{ background: 'rgba(163,230,53,0.1)', border: '1px solid rgba(163,230,53,0.3)', borderRadius: 12, padding: '14px 20px', marginBottom: 28, color: '#bef264', fontSize: 14, fontWeight: 600 }}>
          ✅ Booking confirmed! See you at the studio — payment collected on arrival.
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 36 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 900, margin: '0 0 4px', letterSpacing: '-0.02em' }}>My account</h1>
          <p style={{ color: '#888', margin: 0 }}>{profile?.full_name || user.email}</p>
        </div>
        <SignOutButton />
      </div>

      <section style={{ marginBottom: 48 }}>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 16px' }}>
          Upcoming <span className="pill pill-lime" style={{ fontSize: 12, marginLeft: 8 }}>{upcoming.length}</span>
        </h2>
        {upcoming.length === 0 ? (
          <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 16, padding: 32, textAlign: 'center' }}>
            <p style={{ color: '#888', margin: '0 0 16px' }}>No upcoming appointments</p>
            <a href="/book" className="btn-primary" style={{ fontSize: 14 }}>Book one now →</a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {upcoming.map(b => <BookingCard key={b.id} booking={b} />)}
          </div>
        )}
      </section>

      <section>
        <h2 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 16px' }}>Past bookings</h2>
        {past.length === 0 ? (
          <p style={{ color: '#555', fontSize: 14 }}>No past appointments yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {past.map(b => <BookingCard key={b.id} booking={b} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function BookingCard({ booking }: { booking: Booking }) {
  const date = new Date(booking.start_time);
  const statusStyle: Record<string, { bg: string; color: string; border: string }> = {
    pending:   { bg: 'rgba(251,191,36,0.1)',  color: '#fbbf24', border: 'rgba(251,191,36,0.3)' },
    confirmed: { bg: 'rgba(163,230,53,0.1)',  color: '#bef264', border: 'rgba(163,230,53,0.3)' },
    completed: { bg: 'rgba(148,163,184,0.1)', color: '#94a3b8', border: 'rgba(148,163,184,0.3)' },
    cancelled: { bg: 'rgba(248,113,113,0.1)', color: '#f87171', border: 'rgba(248,113,113,0.3)' },
  };
  const s = statusStyle[booking.status] || statusStyle.pending;

  return (
    <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 14, padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div>
        <p style={{ fontWeight: 700, fontSize: 15, margin: '0 0 4px', color: '#fff' }}>{booking.service?.name}</p>
        <p style={{ color: '#888', fontSize: 13, margin: 0 }}>
          {date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
          {' · '}{date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
          {' · '}{booking.staff?.name}
        </p>
      </div>
      <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`, borderRadius: 999, fontSize: 12, fontWeight: 700, padding: '4px 12px', whiteSpace: 'nowrap' }}>
        {booking.status}
      </span>
    </div>
  );
}
