const TIMEZONE = 'Africa/Kampala';

export const getEATDate = (date: Date = new Date()) => {
  return new Date(date.toLocaleString("en-US", { timeZone: TIMEZONE }));
};

export const isAfterCutoff = (date: Date = new Date()) => {
  const eatDate = getEATDate(date);
  const hours = eatDate.getHours();
  const minutes = eatDate.getMinutes();
  // Cutoff is 08:00:00
  return hours > 8 || (hours === 8 && minutes > 0);
};

export const normalizePhoneNumber = (phone: string) => {
  const cleaned = phone.replace(/\s+/g, '');
  if (cleaned.startsWith('0')) {
    return '256' + cleaned.substring(1);
  }
  return cleaned;
};

export { formatUGX } from './formatters';
