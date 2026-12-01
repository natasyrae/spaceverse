CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'MEMBER' CHECK (role IN ('MEMBER', 'MANAGER', 'ADMIN')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS buildings (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS floors (
  id UUID PRIMARY KEY,
  building_id UUID NOT NULL REFERENCES buildings(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  floor_number INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rooms (
  id UUID PRIMARY KEY,
  floor_id UUID NOT NULL REFERENCES floors(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  room_type TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  facilities TEXT[] NOT NULL DEFAULT '{}',
  layout JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS seats (
  id UUID PRIMARY KEY,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  position JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(room_id, label)
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id),
  room_id UUID NOT NULL REFERENCES rooms(id),
  seat_id UUID REFERENCES seats(id),
  purpose TEXT NOT NULL,
  attendees INTEGER NOT NULL CHECK (attendees > 0),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  time_range TSTZRANGE GENERATED ALWAYS AS (tstzrange(start_at, end_at, '[)')) STORED,
  status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (status IN ('CONFIRMED','CHECKED_IN','COMPLETED','CANCELLED','NO_SHOW')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_at > start_at)
);

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_room_time_excl;
ALTER TABLE bookings ADD CONSTRAINT bookings_room_time_excl EXCLUDE USING gist (room_id WITH =, time_range WITH &&) WHERE (status IN ('CONFIRMED','CHECKED_IN'));
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_seat_time_excl;
ALTER TABLE bookings ADD CONSTRAINT bookings_seat_time_excl EXCLUDE USING gist (seat_id WITH =, time_range WITH &&) WHERE (seat_id IS NOT NULL AND status IN ('CONFIRMED','CHECKED_IN'));

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id, room_id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_user_idx ON bookings(user_id, start_at DESC);
CREATE INDEX IF NOT EXISTS bookings_room_idx ON bookings(room_id, start_at DESC);

INSERT INTO users (id, email, display_name, password_hash, role) VALUES
  ('00000000-0000-0000-0000-000000000001', 'demo@spaceverse.local', 'Jordan Davis', '$2b$10$lXhg1qaRH8dgpY21KZ/Y..5CqIi7ZEYc/IHWv7pcGY9cl82pj4Tn6', 'MEMBER'),
  ('00000000-0000-0000-0000-000000000002', 'admin@spaceverse.local', 'Avery Morgan', '$2b$10$lXhg1qaRH8dgpY21KZ/Y..5CqIi7ZEYc/IHWv7pcGY9cl82pj4Tn6', 'ADMIN')
ON CONFLICT (email) DO NOTHING;

INSERT INTO buildings (id, name, address) VALUES ('10000000-0000-0000-0000-000000000001', 'Northstar HQ', '14 Meridian Way') ON CONFLICT DO NOTHING;
INSERT INTO floors (id, building_id, name, floor_number) VALUES ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Floor 04', 4) ON CONFLICT DO NOTHING;
INSERT INTO rooms (id, floor_id, name, room_type, capacity, facilities, layout) VALUES
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','The Forum','Executive boardroom',8,ARRAY['Screen','Whiteboard'], '{"type":"boardroom"}'),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001','Studio 02','Creative room',12,ARRAY['Display','Pinboard'], '{"type":"studio"}'),
 ('30000000-0000-0000-0000-000000000003','20000000-0000-0000-0000-000000000001','Focus Pods','Open coworking',1,ARRAY['Monitor','Power'], '{"type":"pods"}')
ON CONFLICT DO NOTHING;
INSERT INTO seats (id, room_id, label, position) VALUES
 ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','A-01','{"x":-1,"z":0}'),
 ('40000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000001','A-02','{"x":1,"z":0}'),
 ('40000000-0000-0000-0000-000000000003','30000000-0000-0000-0000-000000000003','P-01','{"x":0,"z":0}')
ON CONFLICT DO NOTHING;
