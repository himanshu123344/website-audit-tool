export type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
  category: string | null;
  image_url: string | null;
  active: boolean;
};

export type Staff = {
  id: string;
  name: string;
  bio: string | null;
  image_url: string | null;
  active: boolean;
};

export type Booking = {
  id: string;
  client_id: string;
  staff_id: string;
  service_id: string;
  start_time: string;
  end_time: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  payment_status: 'unpaid' | 'paid' | 'refunded';
  amount: number | null;
  notes: string | null;
  created_at: string;
  // joined fields
  service?: Service;
  staff?: Staff;
};

export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: 'client' | 'staff' | 'admin';
};
