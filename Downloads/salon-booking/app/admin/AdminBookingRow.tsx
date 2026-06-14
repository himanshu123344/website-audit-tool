'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';

export default function AdminBookingRow({ booking }: { booking: any }) {
  const router = useRouter();
  const supabase = createClient();
  const [updating, setUpdating] = useState(false);

  const date = new Date(booking.start_time);

  const statusColors: Record<string, string> = {
    pending: 'text-amber-700 bg-amber-50',
    confirmed: 'text-green-700 bg-green-50',
    completed: 'text-gray-700 bg-gray-100',
    cancelled: 'text-red-700 bg-red-50',
  };

  async function updateStatus(status: string) {
    setUpdating(true);
    await supabase.from('bookings').update({ status }).eq('id', booking.id);
    router.refresh();
    setUpdating(false);
  }

  return (
    <tr className="border-t border-[#F0EBE3]">
      <td className="p-3">
        {date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
        {' · '}
        {date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
      </td>
      <td className="p-3">{booking.client?.full_name || '—'}</td>
      <td className="p-3">{booking.service?.name}</td>
      <td className="p-3">{booking.staff?.name}</td>
      <td className="p-3">
        <span className={`text-xs px-2 py-1 rounded-full ${statusColors[booking.status]}`}>
          {booking.status}
        </span>
      </td>
      <td className="p-3">
        <span className="text-xs">{booking.payment_status}</span>
      </td>
      <td className="p-3">
        {booking.status === 'pending' || booking.status === 'confirmed' ? (
          <div className="flex gap-2">
            <button
              disabled={updating}
              onClick={() => updateStatus('completed')}
              className="text-xs px-2 py-1 border border-[#D9D2C7] bg-transparent"
            >
              Mark done
            </button>
            <button
              disabled={updating}
              onClick={() => updateStatus('cancelled')}
              className="text-xs px-2 py-1 border border-[#D9D2C7] bg-transparent"
            >
              Cancel
            </button>
          </div>
        ) : null}
      </td>
    </tr>
  );
}
