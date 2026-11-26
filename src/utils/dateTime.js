/**
 * Shared local-date-time parser for network-specific recon serializers.
 * The parser validates the supplied wall-clock value without applying a timezone
 * conversion. Network serializers are responsible for their own output formats.
 */
export function parseIsoLocalDateTime(value) {
  const match = String(value ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/);
  if (!match) throw new Error('Transaction date and time must use YYYY-MM-DD HH:MM:SS.');
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second));
  if (date.getFullYear() !== Number(year) || date.getMonth() + 1 !== Number(month) || date.getDate() !== Number(day) || date.getHours() !== Number(hour) || date.getMinutes() !== Number(minute) || date.getSeconds() !== Number(second)) {
    throw new Error('Transaction date and time is not a valid calendar date/time.');
  }
  return {
    year, month, day, hour, minute, second,
    mmddyy: `${month}${day}${year.slice(-2)}`,
    mmdd: `${month}${day}`,
    hhmmss: `${hour}${minute}${second}`,
    yymmdd: `${year.slice(-2)}${month}${day}`,
  };
}
