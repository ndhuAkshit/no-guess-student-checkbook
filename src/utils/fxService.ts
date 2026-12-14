import { CurrencyCode, FxRateSnapshot } from '../types/checkbook';

export const ALL_CURRENCIES: CurrencyCode[] = [
  'TWD',
  'USD',
  'EUR',
  'JPY',
  'KRW',
  'GBP',
  'HKD',
  'SGD',
  'CNY',
  'THB',
  'MYR',
  'AUD',
];

/**
 * Dated synthetic snapshot rates (TWD per 1 unit of foreign currency).
 * Note: JPY = 0.215 and USD = 32.15 match the hand-checked Test 1 & data pack numbers.
 */
export const SYNTHETIC_FX_SNAPSHOT: FxRateSnapshot = {
  date: '2026-12-14',
  sourceName: 'Course Synthetic Snapshot (Hand-Checked)',
  sourceUrl: 'https://open.er-api.com/v6/latest/TWD',
  isLive: false,
  ratesToTwd: {
    TWD: 1,
    USD: 32.15,
    EUR: 34.8,
    JPY: 0.215,
    KRW: 0.0235,
    GBP: 40.9,
    HKD: 4.13,
    SGD: 24.05,
    CNY: 4.46,
    THB: 0.94,
    MYR: 7.25,
    AUD: 21.1,
  },
};

/**
 * Fetches live FX rates from ExchangeRate-API open access endpoint (no API key, CORS enabled)
 * and converts them into TWD-per-1-unit format.
 */
export async function fetchLiveOnlineFxRates(): Promise<FxRateSnapshot> {
  const url = 'https://open.er-api.com/v6/latest/TWD';
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`FX API returned HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    result?: string;
    time_last_update_utc?: string;
    rates?: Record<string, number>;
  };

  if (data.result !== 'success' || !data.rates) {
    throw new Error('Unexpected response format from open.er-api.com');
  }

  const ratesToTwd = { ...SYNTHETIC_FX_SNAPSHOT.ratesToTwd };
  ALL_CURRENCIES.forEach((code) => {
    if (code === 'TWD') {
      ratesToTwd.TWD = 1;
    } else if (typeof data.rates?.[code] === 'number' && data.rates[code] > 0) {
      // API returns "1 TWD = X foreign". We store "1 foreign = (1/X) TWD".
      ratesToTwd[code] = Math.round((1 / data.rates[code]) * 10000) / 10000;
    }
  });

  const parsedDate = data.time_last_update_utc
    ? new Date(data.time_last_update_utc).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    date: parsedDate,
    sourceName: 'ExchangeRate-API Open Feed (Live Online)',
    sourceUrl: 'https://www.exchangerate-api.com/docs/free',
    isLive: true,
    ratesToTwd,
  };
}
