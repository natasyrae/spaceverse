export function formatBookingTimeRange(startAt: string, endAt: string, timeZone?: string): string {
  const start = new Date(startAt);
  const end = new Date(endAt);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Time unavailable';
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  });

  return `${formatter.format(start)} - ${formatter.format(end)}`;
}
