export const DEFAULT_CURRENCY = 'USD';

export const CURRENCIES = [
  ['LKR', 'Sri Lankan Rupee'],
  ['USD', 'US Dollar'],
  ['EUR', 'Euro'],
  ['GBP', 'British Pound'],
  ['INR', 'Indian Rupee'],
  ['AUD', 'Australian Dollar'],
  ['CAD', 'Canadian Dollar'],
  ['NZD', 'New Zealand Dollar'],
  ['SGD', 'Singapore Dollar'],
  ['AED', 'UAE Dirham'],
  ['SAR', 'Saudi Riyal'],
  ['QAR', 'Qatari Riyal'],
  ['KWD', 'Kuwaiti Dinar'],
  ['MYR', 'Malaysian Ringgit'],
  ['THB', 'Thai Baht'],
  ['JPY', 'Japanese Yen'],
  ['CNY', 'Chinese Yuan'],
  ['KRW', 'South Korean Won'],
  ['PKR', 'Pakistani Rupee'],
  ['BDT', 'Bangladeshi Taka'],
  ['NPR', 'Nepalese Rupee'],
  ['MVR', 'Maldivian Rufiyaa'],
  ['CHF', 'Swiss Franc'],
  ['ZAR', 'South African Rand']
];

/** Format an amount for display. Amounts are never converted between currencies. */
export function formatMoney(amount, currency = DEFAULT_CURRENCY, options = {}) {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', ...options }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}
