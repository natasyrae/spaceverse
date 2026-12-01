const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const DATA_DIR = path.join(ROOT, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const PORT = Number(process.env.PORT || 4173);

const spaces = [
  { id: 'forum', name: 'The Forum', type: 'Executive boardroom', capacity: 8, facilities: ['Screen', 'Whiteboard'], floor: 'Floor 04', location: 'Northstar HQ' },
  { id: 'studio-02', name: 'Studio 02', type: 'Creative room', capacity: 12, facilities: ['Display', 'Pinboard', 'Flexible layout'], floor: 'Floor 04', location: 'Northstar HQ' },
  { id: 'focus-pods', name: 'Focus Pods', type: 'Individual desk', capacity: 1, facilities: ['Monitor', 'Power'], floor: 'Floor 04', location: 'Northstar HQ' },
  { id: 'atlas', name: 'Atlas Room', type: 'Meeting room', capacity: 6, facilities: ['Screen', 'Video conferencing'], floor: 'Floor 03', location: 'Northstar HQ' }
];

function ensureData() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(BOOKINGS_FILE)) fs.writeFileSync(BOOKINGS_FILE, '[]\n', 'utf8');
}

function readBookings() {
  ensureData();
  try { return JSON.parse(fs.readFileSync(BOOKINGS_FILE, 'utf8')); } catch { return []; }
}

function writeBookings(bookings) {
  const temp = `${BOOKINGS_FILE}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(bookings, null, 2) + '\n', 'utf8');
  fs.renameSync(temp, BOOKINGS_FILE);
}

function send(res, status, payload, headers = {}) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  res.writeHead(status, { 'Content-Type': typeof payload === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', ...headers });
  res.end(body);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Invalid JSON')); } });
    req.on('error', reject);
  });
}

function isValidDate(value) { return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)); }
function isValidTime(value) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
function overlaps(aStart, aEnd, bStart, bEnd) { return aStart < bEnd && aEnd > bStart; }

async function api(req, res, pathname, query) {
  if (req.method === 'GET' && pathname === '/api/health') return send(res, 200, { ok: true, service: 'spaceverse-local-api' });
  if (req.method === 'GET' && pathname === '/api/spaces') return send(res, 200, spaces);
  if (req.method === 'GET' && pathname === '/api/bookings') {
    const bookings = readBookings().filter(item => item.status !== 'CANCELLED');
    const filtered = query.get('date') ? bookings.filter(item => item.date === query.get('date')) : bookings;
    return send(res, 200, filtered.sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`)));
  }
  if (req.method === 'POST' && pathname === '/api/bookings') {
    let body;
    try { body = await parseBody(req); } catch { return send(res, 400, { error: 'Request body must be valid JSON.' }); }
    const { spaceId, date, start, end, purpose, attendees } = body;
    const space = spaces.find(item => item.id === spaceId);
    const attendeeCount = Number(attendees);
    if (!space) return send(res, 400, { error: 'Selected space was not found.' });
    if (!isValidDate(date)) return send(res, 400, { error: 'Choose a valid booking date.' });
    if (!isValidTime(start) || !isValidTime(end) || start >= end) return send(res, 400, { error: 'End time must be after start time.' });
    if (!Number.isInteger(attendeeCount) || attendeeCount < 1 || attendeeCount > space.capacity) return send(res, 400, { error: `This space supports 1–${space.capacity} people.` });
    if (String(purpose || '').trim().length < 3) return send(res, 400, { error: 'Add a short purpose for the booking.' });
    const bookings = readBookings();
    const conflict = bookings.find(item => item.status !== 'CANCELLED' && item.spaceId === spaceId && item.date === date && overlaps(start, end, item.start, item.end));
    if (conflict) return send(res, 409, { error: `That space is already booked from ${conflict.start} to ${conflict.end}. Choose another time.`, conflict });
    const booking = { id: crypto.randomUUID(), spaceId, spaceName: space.name, date, start, end, purpose: String(purpose).trim(), attendees: attendeeCount, userName: 'Jordan Davis', status: 'CONFIRMED', createdAt: new Date().toISOString() };
    bookings.push(booking); writeBookings(bookings);
    return send(res, 201, booking);
  }
  const cancelMatch = pathname.match(/^\/api\/bookings\/([^/]+)$/);
  if (req.method === 'DELETE' && cancelMatch) {
    const bookings = readBookings();
    const index = bookings.findIndex(item => item.id === cancelMatch[1]);
    if (index === -1) return send(res, 404, { error: 'Booking was not found.' });
    bookings[index].status = 'CANCELLED'; bookings[index].cancelledAt = new Date().toISOString();
    writeBookings(bookings);
    return send(res, 200, bookings[index]);
  }
  return send(res, 404, { error: 'API route not found.' });
}

function serveStatic(req, res, pathname) {
  const requested = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.normalize(path.join(DIST, requested));
  if (!filePath.startsWith(DIST)) return send(res, 403, 'Forbidden');
  fs.readFile(filePath, (error, data) => {
    if (error) return send(res, 404, 'Not found');
    const ext = path.extname(filePath);
    const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' }); res.end(data);
  });
}

ensureData();
http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return api(req, res, url.pathname, url.searchParams);
    return serveStatic(req, res, url.pathname);
  } catch (error) { send(res, 500, { error: 'Unexpected server error.', detail: error.message }); }
}).listen(PORT, () => console.log(`SpaceVerse running at http://localhost:${PORT}`));
