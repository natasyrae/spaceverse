import { describe, expect, it } from 'vitest';
import { validateBookingDetails } from './booking-validation';

const now = new Date('2026-12-01T10:00:00');
const validBooking = {
  purpose: 'Team sync',
  startAt: '2026-12-01T11:00',
  endAt: '2026-12-01T12:00',
  attendees: 2,
  capacity: 8,
  now,
};

describe('booking form validation', () => {
  it('accepts a future booking within capacity', () => {
    expect(validateBookingDetails(validBooking)).toBeNull();
  });

  it('rejects a booking that starts in the past', () => {
    expect(validateBookingDetails({ ...validBooking, startAt: '2026-12-01T09:59' })).toBe('Bookings must start in the future.');
  });

  it('rejects an end time before the start time', () => {
    expect(validateBookingDetails({ ...validBooking, endAt: '2026-12-01T10:30' })).toBe('End time must be after start time.');
  });

  it('rejects attendees above the room capacity', () => {
    expect(validateBookingDetails({ ...validBooking, attendees: 9 })).toBe('This space supports up to 8 people.');
  });

  it('rejects a purpose that is too short', () => {
    expect(validateBookingDetails({ ...validBooking, purpose: 'Hi' })).toBe('Add a short purpose for the booking.');
  });

  it('rejects a booking with no attendees', () => {
    expect(validateBookingDetails({ ...validBooking, attendees: 0 })).toBe('At least one attendee is required.');
  });

  it('rejects malformed date input', () => {
    expect(validateBookingDetails({ ...validBooking, startAt: 'not-a-date' })).toBe('Choose a valid start and end time.');
  });
});
