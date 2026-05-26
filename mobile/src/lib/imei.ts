/** GSMA IMEI: 15 digits, Luhn check on first 14 (15th is check digit). */
export function isValidImei(imei: string): boolean {
  if (!/^\d{15}$/.test(imei)) return false;
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = parseInt(imei[i]!, 10);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === parseInt(imei[14]!, 10);
}

export function imeiError(imei: string): string | null {
  if (imei.length === 0) return 'IMEI is required';
  if (imei.length !== 15) return `IMEI must be 15 digits (${imei.length}/15)`;
  if (!isValidImei(imei)) return 'Invalid IMEI — check the digits (Luhn failed)';
  return null;
}
