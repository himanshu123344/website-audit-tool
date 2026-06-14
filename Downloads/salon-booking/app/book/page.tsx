import { createClient } from '@/lib/supabase-server';
import { Service, Staff } from '@/lib/types';
import BookingForm from './BookingForm';

export default async function BookPage() {
  const supabase = createClient();
  const { data: services } = await supabase.from('services').select('*').eq('active', true).order('name');
  const { data: staff } = await supabase.from('staff').select('*').eq('active', true).order('name');
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div style={{ paddingTop: 48, paddingBottom: 80 }}>
      <div style={{ marginBottom: 36 }}>
        <span className="pill pill-pink" style={{ marginBottom: 14, display: 'inline-block' }}>📅 Book an appointment</span>
        <h1 style={{ fontSize: 38, fontWeight: 900, margin: '0 0 10px', letterSpacing: '-0.02em' }}>
          Pick your <span className="grad-text">perfect slot</span>
        </h1>
        <p style={{ color: '#888', fontSize: 16, margin: 0 }}>Real-time availability — see exactly what's open right now.</p>
      </div>
      <BookingForm
        services={(services as Service[]) || []}
        staff={(staff as Staff[]) || []}
        isLoggedIn={!!user}
      />
    </div>
  );
}
