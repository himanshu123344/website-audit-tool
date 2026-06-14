import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

export async function POST(req: NextRequest) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Please sign in to book.' }, { status: 401 });
  }

  const { serviceId, staffId, start, end } = await req.json();

  if (!serviceId || !staffId || !start || !end) {
    return NextResponse.json({ error: 'Missing booking details.' }, { status: 400 });
  }

  // Fetch service to get price + name
  const { data: service } = await supabase
    .from('services')
    .select('name, price, duration_minutes')
    .eq('id', serviceId)
    .single();

  if (!service) {
    return NextResponse.json({ error: 'Service not found.' }, { status: 404 });
  }

  // Double-check the slot is still free (re-validate against bookings table)
  const { data: conflict } = await supabase
    .from('bookings')
    .select('id')
    .eq('staff_id', staffId)
    .lt('start_time', end)
    .gt('end_time', start)
    .in('status', ['pending', 'confirmed'])
    .maybeSingle();

  if (conflict) {
    return NextResponse.json(
      { error: 'This slot was just booked by someone else. Please pick another time.' },
      { status: 409 }
    );
  }

  // Create a confirmed booking (payment to be collected at the studio for now)
  const { data: booking, error: bookingError } = await supabase
    .from('bookings')
    .insert({
      client_id: user.id,
      staff_id: staffId,
      service_id: serviceId,
      start_time: start,
      end_time: end,
      status: 'confirmed',
      payment_status: 'unpaid',
      amount: service.price,
    })
    .select()
    .single();

  if (bookingError || !booking) {
    console.error(bookingError);
    return NextResponse.json({ error: 'Could not create booking.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, bookingId: booking.id });
}
