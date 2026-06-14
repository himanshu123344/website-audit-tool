import { addMinutes, format, parse, setHours, setMinutes } from 'date-fns';
import { createClient as createServerClient } from './supabase-server';

export type TimeSlot = {
  start: string; // ISO string
  end: string;
  label: string; // "9:00 AM"
};

/**
 * Returns available time slots for a given staff member, service, and date.
 * Checks staff_availability (weekly hours) minus existing bookings.
 */
export async function getAvailableSlots(
  staffId: string,
  serviceId: string,
  dateStr: string // 'YYYY-MM-DD'
): Promise<TimeSlot[]> {
  const supabase = createClient_();

  // 1. Get service duration
  const { data: service } = await supabase
    .from('services')
    .select('duration_minutes')
    .eq('id', serviceId)
    .single();

  if (!service) return [];
  const duration = service.duration_minutes;

  // 2. Get staff working hours for that day of week
  const date = new Date(dateStr + 'T00:00:00');
  const dayOfWeek = date.getDay();

  const { data: availability } = await supabase
    .from('staff_availability')
    .select('start_time, end_time')
    .eq('staff_id', staffId)
    .eq('day_of_week', dayOfWeek);

  if (!availability || availability.length === 0) return [];

  // 3. Get existing bookings for that staff on that date
  const dayStart = `${dateStr}T00:00:00.000Z`;
  const dayEnd = `${dateStr}T23:59:59.999Z`;

  const { data: existingBookings } = await supabase
    .from('bookings')
    .select('start_time, end_time')
    .eq('staff_id', staffId)
    .gte('start_time', dayStart)
    .lte('start_time', dayEnd)
    .in('status', ['pending', 'confirmed']);

  const booked = existingBookings || [];

  // 4. Generate slots in 30-min increments within working hours
  const slots: TimeSlot[] = [];
  const slotInterval = 30; // minutes

  for (const window of availability) {
    let [startH, startM] = window.start_time.split(':').map(Number);
    let [endH, endM] = window.end_time.split(':').map(Number);

    let current = setMinutes(setHours(date, startH), startM);
    const end = setMinutes(setHours(date, endH), endM);

    while (addMinutes(current, duration) <= end) {
      const slotStart = current;
      const slotEnd = addMinutes(current, duration);

      // Check for overlap with existing bookings
      const overlaps = booked.some((b) => {
        const bStart = new Date(b.start_time);
        const bEnd = new Date(b.end_time);
        return slotStart < bEnd && slotEnd > bStart;
      });

      // Don't show past slots if date is today
      const now = new Date();
      const isPast = slotStart < now;

      if (!overlaps && !isPast) {
        slots.push({
          start: slotStart.toISOString(),
          end: slotEnd.toISOString(),
          label: format(slotStart, 'h:mm a'),
        });
      }

      current = addMinutes(current, slotInterval);
    }
  }

  return slots;
}

function createClient_() {
  return createServerClient();
}
