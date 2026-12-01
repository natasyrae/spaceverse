const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export type User = { id: string; email: string; displayName: string; role: string };
export type SpaceSeat = { id: string; label: string; position?: { x?: number; z?: number } };
export type SpaceLayout = { type?: string };
export type Space = { id: string; name: string; type: string; capacity: number; facilities: string[]; building: string; floor: string; layout?: SpaceLayout; seats?: SpaceSeat[] };
export type Booking = { id: string; roomId: string; seatId?: string | null; roomName: string; purpose: string; attendees: number; startAt: string; endAt: string; status: string };

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { ...options, credentials: 'include', headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed');
  return data as T;
}

export { API_URL };
