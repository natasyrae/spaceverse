import { describe, expect, it } from 'vitest';
import { formatBookingTimeRange } from './booking-display';

describe('booking time display', () => {
  it('formats the complete start and end time', () => {
    expect(formatBookingTimeRange('2099-05-01T09:00:00Z', '2099-05-01T10:30:00Z', 'UTC')).toBe('9:00 AM - 10:30 AM');
  });

  it('handles invalid timestamps without throwing', () => {
    expect(formatBookingTimeRange('not-a-date', '2099-05-01T10:30:00Z', 'UTC')).toBe('Time unavailable');
  });
});
