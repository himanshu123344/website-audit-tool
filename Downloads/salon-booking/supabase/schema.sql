-- ============================================
-- SALON BOOKING SYSTEM - DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================
-- PROFILES (extends Supabase auth.users)
-- ============================================
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  phone text,
  role text default 'client' check (role in ('client', 'staff', 'admin')),
  created_at timestamp with time zone default now()
);

-- Auto-create profile when a new user signs up
create function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- SERVICES
-- ============================================
create table services (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  description text,
  duration_minutes integer not null,
  price numeric(10,2) not null,
  category text,
  image_url text,
  active boolean default true,
  created_at timestamp with time zone default now()
);

-- ============================================
-- STAFF (stylists / therapists)
-- ============================================
create table staff (
  id uuid default uuid_generate_v4() primary key,
  profile_id uuid references profiles(id),
  name text not null,
  bio text,
  image_url text,
  active boolean default true,
  created_at timestamp with time zone default now()
);

-- which staff can perform which services
create table staff_services (
  staff_id uuid references staff(id) on delete cascade,
  service_id uuid references services(id) on delete cascade,
  primary key (staff_id, service_id)
);

-- ============================================
-- STAFF AVAILABILITY (weekly recurring hours)
-- ============================================
create table staff_availability (
  id uuid default uuid_generate_v4() primary key,
  staff_id uuid references staff(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6), -- 0=Sunday
  start_time time not null,
  end_time time not null
);

-- ============================================
-- BOOKINGS
-- ============================================
create table bookings (
  id uuid default uuid_generate_v4() primary key,
  client_id uuid references profiles(id),
  staff_id uuid references staff(id),
  service_id uuid references services(id),
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  status text default 'pending' check (status in ('pending','confirmed','completed','cancelled')),
  payment_status text default 'unpaid' check (payment_status in ('unpaid','paid','refunded')),
  stripe_session_id text,
  amount numeric(10,2),
  notes text,
  created_at timestamp with time zone default now()
);

create index idx_bookings_staff_time on bookings(staff_id, start_time);
create index idx_bookings_client on bookings(client_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
alter table profiles enable row level security;
alter table services enable row level security;
alter table staff enable row level security;
alter table staff_services enable row level security;
alter table staff_availability enable row level security;
alter table bookings enable row level security;

-- Profiles: users can read/update their own profile
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- Services: anyone can view active services
create policy "Anyone can view active services" on services for select using (active = true);

-- Staff: anyone can view active staff
create policy "Anyone can view active staff" on staff for select using (active = true);
create policy "Anyone can view staff services" on staff_services for select using (true);
create policy "Anyone can view staff availability" on staff_availability for select using (true);

-- Bookings: clients can view/create their own bookings
create policy "Clients can view own bookings" on bookings for select using (auth.uid() = client_id);
create policy "Clients can create bookings" on bookings for insert with check (auth.uid() = client_id);

-- Admin policies (admins can do everything) - checks role in profiles
create policy "Admins manage services" on services for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);
create policy "Admins manage staff" on staff for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);
create policy "Admins manage staff_services" on staff_services for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);
create policy "Admins manage availability" on staff_availability for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);
create policy "Admins manage all bookings" on bookings for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
);

-- ============================================
-- SEED DATA (sample services & staff)
-- ============================================
insert into services (name, description, duration_minutes, price, category) values
  ('Signature Haircut', 'Wash, cut, and style by a senior stylist', 30, 1200, 'Hair'),
  ('Color & Balayage', 'Full color or balayage with toner', 90, 4500, 'Hair'),
  ('Hydrating Facial', 'Deep cleanse and hydration treatment', 60, 2800, 'Skin'),
  ('Gel Manicure', 'Long-lasting gel polish manicure', 45, 1500, 'Nails');

insert into staff (name, bio) values
  ('Priya Nair', 'Senior stylist, 8 years experience'),
  ('Marco Silva', 'Color specialist'),
  ('Jade Whitfield', 'Skin & wellness therapist');

-- Link staff to services (example: every staff does every service for demo)
insert into staff_services (staff_id, service_id)
select s.id, sv.id from staff s, services sv;

-- Default availability: Mon-Sat, 9am - 7pm for all staff
insert into staff_availability (staff_id, day_of_week, start_time, end_time)
select s.id, d, '09:00', '19:00'
from staff s, generate_series(1,6) d;
