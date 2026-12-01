const toast = document.getElementById('toast');
const modal = document.getElementById('modal');
const form = document.getElementById('bookingForm');
const API = '/api';
let spaces = [];

const showToast = (title, body) => {
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastBody').textContent = body;
  toast.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.remove('show'), 4200);
};

const escapeHtml = value => String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[char]));
const formatDate = value => new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const openModal = spaceId => {
  const select = document.getElementById('bookingSpace');
  select.innerHTML = spaces.map(space => `<option value="${space.id}">${escapeHtml(space.name)} · ${space.capacity} seats</option>`).join('');
  if (spaceId) select.value = spaceId;
  const selected = spaces.find(space => space.id === select.value);
  document.getElementById('bookingAttendees').max = selected?.capacity || 1;
  document.getElementById('bookingAttendees').value = 1;
  document.getElementById('bookingError').textContent = '';
  document.getElementById('bookingPurpose').value = '';
  modal.classList.add('open');
};

async function api(path, options) {
  const response = await fetch(`${API}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function createBookingsPanel() {
  const grid = document.querySelector('.dash-grid');
  const card = document.createElement('article');
  card.className = 'dash-card my-bookings-card';
  card.innerHTML = '<div class="card-head"><span>My bookings</span><button class="text-btn" id="refreshBookings">Refresh</button></div><div id="myBookingsList"><span class="loading-line">Loading bookings…</span></div>';
  grid.appendChild(card);
  document.getElementById('refreshBookings').onclick = loadBookings;
}

async function loadBookings() {
  const list = document.getElementById('myBookingsList');
  if (!list) return;
  try {
    const bookings = await api('/bookings');
    if (!bookings.length) {
      list.innerHTML = '<div class="empty-bookings"><strong>No bookings yet</strong><span>Reserve a room or desk to see it here.</span></div>';
      return;
    }
    list.innerHTML = bookings.map(booking => `<div class="my-booking"><div><strong>${escapeHtml(booking.spaceName)}</strong><span>${formatDate(booking.date)} · ${booking.start}–${booking.end}</span><small>${escapeHtml(booking.purpose)} · ${booking.attendees} ${booking.attendees === 1 ? 'person' : 'people'}</small></div><button class="cancel-booking" data-id="${booking.id}">Cancel</button></div>`).join('');
    list.querySelectorAll('.cancel-booking').forEach(button => button.onclick = () => cancelBooking(button.dataset.id));
  } catch (error) {
    list.innerHTML = `<div class="empty-bookings"><strong>Server unavailable</strong><span>${escapeHtml(error.message)}</span></div>`;
  }
}

async function cancelBooking(id) {
  if (!window.confirm('Cancel this booking?')) return;
  try {
    await api(`/bookings/${id}`, { method: 'DELETE' });
    showToast('Booking cancelled', 'The space is available again.');
    loadBookings();
  } catch (error) { showToast('Could not cancel', error.message); }
}

document.getElementById('toastClose').onclick = () => toast.classList.remove('show');
document.getElementById('modalClose').onclick = () => modal.classList.remove('open');
modal.addEventListener('click', event => { if (event.target === modal) modal.classList.remove('open'); });
document.getElementById('signInBtn').onclick = () => showToast('Demo account active', 'You are using Jordan Davis for this local workspace.');
document.getElementById('demoBtn').onclick = () => document.getElementById('explore').scrollIntoView({ behavior: 'smooth' });
document.getElementById('heroExplore').onclick = () => document.getElementById('explore').scrollIntoView({ behavior: 'smooth' });
document.getElementById('dashExplore').onclick = () => document.getElementById('booking').scrollIntoView({ behavior: 'smooth', block: 'center' });
document.getElementById('watchBtn').onclick = () => document.getElementById('how').scrollIntoView({ behavior: 'smooth' });
document.getElementById('finalDemoBtn').onclick = () => openModal('forum');
document.getElementById('caseStudyBtn').onclick = () => showToast('Case study', 'The implementation notes are in docs/PROJECT_STATUS.md.');
document.getElementById('selectSeat').onclick = () => openModal('forum');
document.getElementById('reserveRoom').onclick = () => openModal('forum');
document.getElementById('allSpaces').onclick = () => document.getElementById('booking').scrollIntoView({ behavior: 'smooth', block: 'center' });
document.getElementById('notifBtn').onclick = () => showToast('No new notifications', 'You are all caught up for this local workspace.');
document.getElementById('themeToggle').onclick = () => showToast('Theme control ready', 'The workspace currently uses the SpaceVerse dark theme.');
document.querySelectorAll('.book-space').forEach(button => button.onclick = () => openModal(spaces.find(space => space.name === button.dataset.space)?.id));

document.getElementById('bookingSpace').addEventListener('change', event => {
  const space = spaces.find(item => item.id === event.target.value);
  document.getElementById('bookingAttendees').max = space?.capacity || 1;
  if (Number(document.getElementById('bookingAttendees').value) > space.capacity) document.getElementById('bookingAttendees').value = space.capacity;
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = document.getElementById('bookingSubmit');
  const errorBox = document.getElementById('bookingError');
  errorBox.textContent = '';
  submit.disabled = true; submit.textContent = 'Checking availability…';
  const payload = Object.fromEntries(new FormData(form).entries());
  payload.attendees = Number(payload.attendees);
  try {
    const booking = await api('/bookings', { method: 'POST', body: JSON.stringify(payload) });
    modal.classList.remove('open');
    showToast('Booking confirmed', `${booking.spaceName} · ${formatDate(booking.date)} · ${booking.start}–${booking.end}`);
    await loadBookings();
  } catch (error) { errorBox.textContent = error.message; }
  submit.disabled = false; submit.textContent = 'Confirm booking';
});

const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) entry.target.classList.add('visible'); }), { threshold: .12 });
document.querySelectorAll('.reveal').forEach(element => observer.observe(element));

async function boot() {
  try {
    spaces = await api('/spaces');
    const dateInput = document.getElementById('bookingDate');
    const today = new Date();
    const iso = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateInput.min = iso; dateInput.value = iso;
    createBookingsPanel();
    await loadBookings();
  } catch (error) { showToast('Local API belum berjalan', 'Jalankan npm start di folder SpaceVerse.'); }
}
boot();
