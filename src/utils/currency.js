export const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'USD ($) · United States', rateFromUsd: 1, roundTo: 1 },
  { code: 'INR', symbol: '₹', label: 'INR (₹) · India', rateFromUsd: 84, roundTo: 50 },
  { code: 'EUR', symbol: '€', label: 'EUR (€) · Europe', rateFromUsd: 0.92, roundTo: 1 },
  { code: 'GBP', symbol: '£', label: 'GBP (£) · United Kingdom', rateFromUsd: 0.79, roundTo: 1 },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥) · Japan', rateFromUsd: 150, roundTo: 100 },
  { code: 'AED', symbol: 'AED ', label: 'AED · UAE', rateFromUsd: 3.67, roundTo: 5 },
  { code: 'THB', symbol: '฿', label: 'THB (฿) · Thailand', rateFromUsd: 34, roundTo: 50 },
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$) · Singapore', rateFromUsd: 1.34, roundTo: 1 },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$) · Australia', rateFromUsd: 1.53, roundTo: 1 },
  { code: 'CAD', symbol: 'C$', label: 'CAD (C$) · Canada', rateFromUsd: 1.39, roundTo: 1 },
];

const TIMEZONE_TO_CURRENCY = [
  ['Asia/Kolkata', 'INR'],
  ['Asia/Calcutta', 'INR'],
  ['Asia/Tokyo', 'JPY'],
  ['Asia/Dubai', 'AED'],
  ['Asia/Bangkok', 'THB'],
  ['Asia/Singapore', 'SGD'],
  ['Australia/', 'AUD'],
  ['Europe/London', 'GBP'],
  ['Europe/', 'EUR'],
  ['America/Toronto', 'CAD'],
  ['America/Vancouver', 'CAD'],
  ['America/Montreal', 'CAD'],
];

const LOCALE_REGION_TO_CURRENCY = {
  IN: 'INR',
  US: 'USD',
  GB: 'GBP',
  UK: 'GBP',
  JP: 'JPY',
  AE: 'AED',
  TH: 'THB',
  SG: 'SGD',
  AU: 'AUD',
  CA: 'CAD',
  FR: 'EUR',
  DE: 'EUR',
  IT: 'EUR',
  ES: 'EUR',
  NL: 'EUR',
  PT: 'EUR',
  AT: 'EUR',
  BE: 'EUR',
  IE: 'EUR',
  GR: 'EUR',
};

export function detectUserCurrencyCode() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    for (const [prefix, code] of TIMEZONE_TO_CURRENCY) {
      if (tz === prefix || tz.startsWith(prefix)) {
        return code;
      }
    }

    const lang =
      (typeof navigator !== 'undefined' &&
        (navigator.language || navigator.languages?.[0])) ||
      '';
    const region = lang.split(/[-_]/)[1]?.toUpperCase();
    if (region && LOCALE_REGION_TO_CURRENCY[region]) {
      return LOCALE_REGION_TO_CURRENCY[region];
    }
  } catch {
    // Fallback to USD
  }
  return 'USD';
}

export function getCurrencyMeta(code) {
  return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
}

function roundNice(value, roundTo) {
  if (value <= 0) return 0;
  if (roundTo <= 1) return Math.max(1, Math.round(value));
  return Math.max(roundTo, Math.round(value / roundTo) * roundTo);
}

export function formatConvertedAmount(usdAmount, currencyCode) {
  if (usdAmount <= 0) return 'Free';
  const meta = getCurrencyMeta(currencyCode);
  const converted = usdAmount * meta.rateFromUsd;
  const rounded =
    converted < meta.roundTo && meta.roundTo > 1
      ? Math.max(10, Math.round(converted / 10) * 10)
      : roundNice(converted, meta.roundTo);
  return `${meta.symbol}${rounded.toLocaleString()}`;
}

export function formatUsdRange(minUsd, maxUsd, currencyCode) {
  const minText = minUsd === 0 ? 'Free' : formatConvertedAmount(minUsd, currencyCode);
  const maxText = formatConvertedAmount(maxUsd, currencyCode);
  if (minText === maxText) return minText;
  return `${minText}–${maxText}`;
}
