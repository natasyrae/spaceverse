'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, LayoutDashboard, LogOut, Map, RefreshCw, Search, Settings, Sparkles, X } from 'lucide-react';
import { api, API_URL, Booking, Space, User } from '../../lib/api';
import { formatBookingTimeRange } from '../../lib/booking-display';
import { validateBookingDetails } from '../../lib/booking-validation';
import RoomViewer from '../components/RoomViewer';

const initialDate = () => {
  const date = new Date(Date.now() + 86400000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

const initialEndDate = () => {
  const date = new Date(Date.now() + 90000000);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export default function DashboardClient() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [purpose, setPurpose] = useState('Team working session');
  const [startAt, setStartAt] = useState(initialDate());
  const [endAt, setEndAt] = useState(initialEndDate());
  const [attendees, setAttendees] = useState(2);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const visibleSpaces = useMemo(
    () => spaces.filter((space) => `${space.name} ${space.type} ${space.facilities.join(' ')}`.toLowerCase().includes(query.toLowerCase())),
    [spaces, query],
  );

  async function refresh() {
    const [spaceData, bookingData] = await Promise.all([api<Space[]>('/api/spaces'), api<Booking[]>('/api/bookings')]);
    setSpaces(spaceData);
    setBookings(bookingData);
  }

  useEffect(() => {
    (async () => {
      try {
        const me = await api<{ user: User }>('/api/me');
        const [spaceData, bookingData] = await Promise.all([api<Space[]>('/api/spaces'), api<Booking[]>('/api/bookings')]);
        setUser(me.user);
        setSpaces(spaceData);
        setBookings(bookingData);
        setSelectedSpace(spaceData[0] || null);
      } catch {
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  useEffect(() => {
    if (!user) return;
    const events = new EventSource(`${API_URL}/api/events`, { withCredentials: true });
    events.addEventListener('availability', () => {
      refresh().catch(() => undefined);
    });
    return () => events.close();
  }, [user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedSpace || submitting) return;

    const formData = new FormData(event.currentTarget);
    const formPurpose = String(formData.get('purpose') || '').trim();
    const formAttendees = Number(formData.get('attendees') || 1);
    const formStart = String(formData.get('startAt') || startAt);
    const formEnd = String(formData.get('endAt') || endAt);
    const validationError = validateBookingDetails({
      purpose: formPurpose,
      startAt: formStart,
      endAt: formEnd,
      attendees: formAttendees,
      capacity: selectedSpace.capacity,
    });

    if (validationError) {
      setError(validationError);
      setNotice('');
      return;
    }

    const seatId = selectedSpace.seats?.find((seat) => seat.label === selectedSeat)?.id || null;
    setError('');
    setNotice('');
    setSubmitting(true);

    try {
      await api('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          roomId: selectedSpace.id,
          seatId,
          purpose: formPurpose,
          attendees: formAttendees,
          startAt: new Date(formStart).toISOString(),
          endAt: new Date(formEnd).toISOString(),
        }),
      });
      await refresh();
      setNotice('Booking confirmed and saved to PostgreSQL.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  }

  async function cancel(id: string) {
    try {
      await api(`/api/bookings/${id}`, { method: 'DELETE' });
      setNotice('Booking cancelled.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel booking');
    }
  }

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    router.replace('/');
  }

  if (loading || !user) {
    return <main className="loading-screen"><span className="loader" /><p>Loading your workspace...</p></main>;
  }

  return (
    <main className="app-shell">
      <aside className="app-sidebar">
        <Link className="brand" href="/"><span className="brand-mark"><i /><i /><i /></span>SPACEVERSE</Link>
        <div className="profile-chip"><span className="avatar">JD</span><div><b>{user.displayName}</b><small>{user.role}</small></div></div>
        <nav className="side-menu"><a className="active"><LayoutDashboard size={16} />Overview</a><a href="#spaces"><Map size={16} />Find a space</a><a href="#calendar"><CalendarDays size={16} />Calendar</a><a href="#analytics"><Sparkles size={16} />Analytics</a></nav>
        <div className="side-bottom"><a href="#settings"><Settings size={16} />Settings</a><button onClick={logout}><LogOut size={16} />Log out</button></div>
      </aside>

      <section className="workspace-main">
        <header className="workspace-header"><div><span className="eyebrow">THURSDAY / NORTHSTAR HQ</span><h1>Good morning, {user.displayName.split(' ')[0]} <span>*</span></h1></div><button className="icon-button" onClick={() => refresh()} aria-label="Refresh data"><RefreshCw size={16} /></button></header>
        <div className="metric-row"><div className="metric"><span>RESERVATIONS</span><strong>{bookings.length}</strong><small>saved to your account</small></div><div className="metric"><span>ACTIVE SPACES</span><strong>{spaces.length}</strong><small>across Northstar HQ</small></div><div className="metric accent"><span>WORKSPACE PULSE</span><strong>68%</strong><small>illustrative occupancy view</small></div></div>
        {notice && <div className="notice success" role="status">{notice}</div>}
        {error && <div className="notice error" role="alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error"><X size={14} /></button></div>}

        <div className="dashboard-grid">
          <section id="spaces" className="panel spaces-panel">
            <div className="panel-heading"><div><span className="eyebrow">01 / EXPLORE</span><h2>Find your space</h2></div><div className="search-field"><Search size={15} /><input aria-label="Search spaces" placeholder="Search rooms or facilities" value={query} onChange={(event) => setQuery(event.target.value)} /></div></div>
            <div className="space-list">
              {visibleSpaces.length === 0 ? <div className="empty-state">No spaces match &quot;{query}&quot;. Try another search.</div> : visibleSpaces.map((space) => <button key={space.id} className={`space-card ${selectedSpace?.id === space.id ? 'selected' : ''}`} onClick={() => { setSelectedSpace(space); setSelectedSeat(null); setAttendees(Math.min(2, space.capacity)); }}><span className="space-icon">o</span><span className="space-info"><b>{space.name}</b><small>{space.type} - {space.capacity} seats</small><em>{space.facilities.join(' - ')}</em></span><span className="space-status">Available <span>-&gt;</span></span></button>)}
            </div>
          </section>

          <section className="panel viewer-panel"><div className="panel-heading"><div><span className="eyebrow">02 / ROOM EXPLORER</span><h2>{selectedSpace?.name || 'Choose a room'}</h2></div><span className="live-dot">LIVE VIEW</span></div>{selectedSpace ? <RoomViewer key={selectedSpace.id} space={selectedSpace} selectedSeat={selectedSeat} onSelectSeat={setSelectedSeat} /> : <div className="empty-state">Choose a room to inspect it.</div>}</section>

          <section className="panel booking-panel">
            <div className="panel-heading"><div><span className="eyebrow">03 / RESERVE</span><h2>Book this space</h2></div></div>
            <form onSubmit={submit} className="booking-form"><label>Purpose<input name="purpose" value={purpose} onChange={(event) => setPurpose(event.target.value)} required /></label><div className="form-columns"><label>Starts<input name="startAt" type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required /></label><label>Ends<input name="endAt" type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required /></label></div><label>Attendees<input name="attendees" type="number" min="1" max={selectedSpace?.capacity || 1} value={attendees} onChange={(event) => setAttendees(Number(event.target.value))} required /></label>{selectedSeat && <div className="seat-selected">Seat {selectedSeat} selected - click another available chair to change</div>}<button className="button primary full" disabled={!selectedSpace || submitting}>{submitting ? 'Saving booking...' : 'Confirm real booking'}</button></form>
          </section>

          <section id="calendar" className="panel bookings-panel"><div className="panel-heading"><div><span className="eyebrow">04 / YOUR CALENDAR</span><h2>Upcoming bookings</h2></div><button className="text-link" onClick={() => refresh()}>Refresh</button></div>{bookings.length === 0 ? <div className="empty-state">No bookings yet. Select a room above to create one.</div> : <div className="booking-list">{bookings.map((booking) => <div className="booking-row" key={booking.id}><div className="booking-date"><b>{new Date(booking.startAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</b><small>{formatBookingTimeRange(booking.startAt, booking.endAt)}</small></div><div><b>{booking.roomName}</b><small>{booking.purpose} - {booking.attendees} people</small></div><button className="cancel-button" onClick={() => cancel(booking.id)}>Cancel</button></div>)}</div>}</section>
        </div>
      </section>
    </main>
  );
}
