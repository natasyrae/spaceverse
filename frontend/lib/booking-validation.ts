export type BookingValidationInput = {
  purpose: string;
  startAt: string;
  endAt: string;
  attendees: number;
  capacity: number;
  now?: Date;
};

export function validateBookingDetails({ purpose, startAt, endAt, attendees, capacity, now = new Date() }: BookingValidationInput): string | null {
  if (purpose.trim().length < 3) {
    return 'Add a short purpose for the booking.';
  }

  const start = new Date(startAt);
  const end = new Date(endAt);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Choose a valid start and end time.';
  }
  if (start.getTime() <= now.getTime()) {
    return 'Bookings must start in the future.';
  }
  if (end.getTime() <= start.getTime()) {
    return 'End time must be after start time.';
  }
  if (!Number.isInteger(attendees) || attendees < 1) {
    return 'At least one attendee is required.';
  }
  if (attendees > capacity) {
    return `This space supports up to ${capacity} people.`;
  }

  return null;
}
