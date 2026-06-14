import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase-server';
import { Booking, Service, Staff } from '@/lib/types';
import AdminBookingRow from './AdminBookingRow';

export default async function AdminPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto py-10 text-center">
        <h1 className="font-serif text-2xl font-medium mb-2">Admin access only</h1>
        <p className="text-[#8A8278]">
          Your account does not have admin permissions. Ask the studio owner
          to set your role to &quot;admin&quot; in the profiles table.
        </p>
      </div>
    );
  }

  const { data: bookings } = await supabase
    .from('bookings')
    .select('*, service:services(*), staff:staff(*), client:profiles(*)')
    .order('start_time', { ascending: true });

  const { data: services } = await supabase.from('services').select('*');
  const { data: staff } = await supabase.from('staff').select('*');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todaysBookings = (bookings as any[] | null)?.filter((b) => {
    const d = new Date(b.start_time);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  }) || [];

  const upcomingRevenue = (bookings as any[] | null)
    ?.filter((b) => b.payment_status === 'paid')
    .reduce((sum, b) => sum + Number(b.amount || 0), 0) || 0;

  return (
    <div className="py-6">
      <h1 className="font-serif text-3xl font-medium mb-6">Admin dashboard</h1>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCard label="Today's bookings" value={todaysBookings.length.toString()} />
        <StatCard label="Total services" value={(services?.length || 0).toString()} />
        <StatCard label="Revenue collected" value={`₹${upcomingRevenue.toLocaleString('en-IN')}`} />
      </div>

      <h2 className="font-medium mb-3">All bookings</h2>
      <div className="bg-white border border-[#D9D2C7] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#F8F3EC] text-left text-[#8A8278]">
            <tr>
              <th className="p-3">Date & time</th>
              <th className="p-3">Client</th>
              <th className="p-3">Service</th>
              <th className="p-3">Stylist</th>
              <th className="p-3">Status</th>
              <th className="p-3">Payment</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {(bookings as any[] | null)?.map((b) => (
              <AdminBookingRow key={b.id} booking={b} />
            ))}
          </tbody>
        </table>
        {(!bookings || bookings.length === 0) && (
          <p className="p-4 text-sm text-[#8A8278]">No bookings yet.</p>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-[#D9D2C7] rounded-xl p-4">
      <p className="text-sm text-[#8A8278] mb-1">{label}</p>
      <p className="text-2xl font-medium">{value}</p>
    </div>
  );
}
