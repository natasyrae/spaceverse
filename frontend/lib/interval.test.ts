import { describe, expect, it } from 'vitest';
import { overlaps } from './interval';

describe('booking interval rules', () => {
  it('allows adjacent reservations', () => expect(overlaps('09:00', '10:00', '10:00', '11:00')).toBe(false));
  it('rejects overlapping reservations', () => expect(overlaps('09:00', '10:00', '09:30', '11:00')).toBe(true));
});
