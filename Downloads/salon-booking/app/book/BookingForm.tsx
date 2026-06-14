'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Service, Staff } from '@/lib/types';
import { TimeSlot } from '@/lib/availability';

export default function BookingForm({ services, staff, isLoggedIn }: { services: Service[]; staff: Staff[]; isLoggedIn: boolean }) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(services[0]?.id || '');
  const [staffId, setStaffId] = useState(staff[0]?.id || '');
  const [date, setDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!serviceId || !staffId || !date) return;
    setLoadingSlots(true); setSelectedSlot(null);
    fetch(`/api/bookings/slots?serviceId=${serviceId}&staffId=${staffId}&date=${date}`)
      .then(r => r.json()).then(d => setSlots(d.slots || [])).catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [serviceId, staffId, date]);

  async function handleConfirm() {
    if (!selectedSlot) return;
    if (!isLoggedIn) { router.push('/login'); return; }
    setSubmitting(true); setError('');
    const res = await fetch('/api/checkout', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceId, staffId, start: selectedSlot.start, end: selectedSlot.end }),
    });
    const data = await res.json();
    if (data.success) { router.push('/account?booking=success'); router.refresh(); }
    else { setError(data.error || 'Something went wrong.'); setSubmitting(false); }
  }

  const selectedService = services.find(s => s.id === serviceId);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
      {/* LEFT: Pickers */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Service */}
        <div>
          <label>Choose a service</label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 6 }}>
            {services.map(s => (
              <button key={s.id} onClick={() => setServiceId(s.id)} style={{
                background: serviceId === s.id ? 'linear-gradient(135deg,rgba(124,58,237,0.3),rgba(236,72,153,0.3))' : '#1a1a1a',
                border: serviceId === s.id ? '1.5px solid #7C3AED' : '1.5px solid #2a2a2a',
                borderRadius: 12, padding: '14px 16px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
              }}>
                <p style={{ color: '#fff', fontWeight: 700, fontSize: 14, margin: '0 0 4px' }}>{s.name}</p>
                <p style={{ color: '#888', fontSize: 12, margin: 0 }}>{s.duration_minutes} min · ₹{s.price}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Staff */}
        <div>
          <label>Choose a stylist</label>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            {staff.map(s => (
              <button key={s.id} onClick={() => setStaffId(s.id)} style={{
                background: staffId === s.id ? 'linear-gradient(135deg,rgba(124,58,237,0.3),rgba(236,72,153,0.3))' : '#1a1a1a',
                border: staffId === s.id ? '1.5px solid #7C3AED' : '1.5px solid #2a2a2a',
                borderRadius: 999, padding: '10px 20px', cursor: 'pointer', color: '#fff', fontSize: 14, fontWeight: 600, transition: 'all 0.2s',
              }}>{s.name}</button>
            ))}
          </div>
        </div>

        {/* Date */}
        <div>
          <label>Pick a date</label>
          <input type="date" value={date} min={new Date().toISOString().split('T')[0]}
            onChange={e => setDate(e.target.value)} style={{ marginTop: 6 }} />
        </div>

        {/* Slots */}
        <div>
          <label>Available time slots</label>
          {loadingSlots ? (
            <div style={{ color: '#888', fontSize: 14, padding: '16px 0' }}>Loading availability...</div>
          ) : slots.length === 0 ? (
            <div style={{ color: '#888', fontSize: 14, padding: '16px 0' }}>No slots available. Try another date or stylist.</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 8, marginTop: 6 }}>
              {slots.map(slot => (
                <button key={slot.start} onClick={() => setSelectedSlot(slot)} style={{
                  background: selectedSlot?.start === slot.start ? 'linear-gradient(135deg,#7C3AED,#EC4899)' : '#1a1a1a',
                  border: selectedSlot?.start === slot.start ? '1.5px solid transparent' : '1.5px solid #2a2a2a',
                  borderRadius: 10, padding: '10px 8px', cursor: 'pointer',
                  color: '#fff', fontSize: 13, fontWeight: 600, transition: 'all 0.2s',
                }}>{slot.label}</button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: Summary card */}
      <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 16, padding: 24, position: 'sticky', top: 80 }}>
        <p style={{ fontWeight: 800, fontSize: 16, margin: '0 0 20px' }}>Booking summary</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
          <Row label="Service" value={selectedService?.name || '—'} />
          <Row label="Duration" value={selectedService ? `${selectedService.duration_minutes} min` : '—'} />
          <Row label="Stylist" value={staff.find(s => s.id === staffId)?.name || '—'} />
          <Row label="Date" value={date || '—'} />
          <Row label="Time" value={selectedSlot?.label || 'Select a slot'} />
        </div>

        <div style={{ borderTop: '1px solid #2a2a2a', paddingTop: 16, marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#888', fontSize: 14 }}>Total</span>
            <span style={{ fontWeight: 900, fontSize: 22, background: 'linear-gradient(135deg,#7C3AED,#EC4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              ₹{selectedService?.price ?? '—'}
            </span>
          </div>
          <p style={{ color: '#555', fontSize: 12, margin: '6px 0 0' }}>Pay at the studio</p>
        </div>

        {error && <p style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>{error}</p>}

        <button onClick={handleConfirm} disabled={!selectedSlot || submitting} className="btn-primary" style={{ width: '100%', textAlign: 'center' }}>
          {submitting ? 'Confirming...' : !isLoggedIn ? 'Sign in to book →' : 'Confirm booking →'}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <span style={{ color: '#888', fontSize: 13 }}>{label}</span>
      <span style={{ color: '#fff', fontSize: 13, fontWeight: 600, textAlign: 'right', maxWidth: '60%' }}>{value}</span>
    </div>
  );
}
