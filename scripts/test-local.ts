import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fetchPriceHistory } from '../lambda/price-fetcher';
import { sendLineMessage } from '../lambda/line-client';

function loadEnvFile() {
  const envPath = resolve(__dirname, '..', '.env');
  try {
    const content = readFileSync(envPath, 'utf-8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex);
      const value = trimmed.slice(eqIndex + 1);
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  } catch {
    // .env file not found, skip
  }
}

async function main() {
  loadEnvFile();
  const shouldSend = process.argv.includes('--send');
  const ticker = process.env.TICKER_SYMBOL ?? 'ACWI';
  const lookbackDays = Number(process.env.LOOKBACK_DAYS ?? '45');
  const threshold = Number(process.env.DROP_THRESHOLD_PERCENT ?? '10');

  console.log(`Fetching ${lookbackDays} days of ${ticker} data...`);
  const prices = await fetchPriceHistory(ticker, lookbackDays);

  if (prices.length === 0) {
    console.error('No price data returned');
    process.exit(1);
  }

  const high45d = Math.max(...prices.map((p) => p.close));
  const latestPrice = prices[prices.length - 1].close;
  const dropPercent = ((high45d - latestPrice) / high45d) * 100;

  console.log('--- Results ---');
  console.log(`Ticker:        ${ticker}`);
  console.log(`Data points:   ${prices.length}`);
  console.log(`Latest date:   ${prices[prices.length - 1].date.toISOString().slice(0, 10)}`);
  console.log(`Latest price:  $${latestPrice.toFixed(2)}`);
  console.log(`45-day high:   $${high45d.toFixed(2)}`);
  console.log(`Drop:          ${dropPercent.toFixed(2)}%`);
  console.log(`Threshold:     ${threshold}%`);
  console.log(`Alert?         ${dropPercent >= threshold ? 'YES' : 'NO'}`);

  if (shouldSend) {
    const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
    const userId = process.env.LINE_USER_ID;
    if (!token || !userId) {
      console.error(
        'Set LINE_CHANNEL_ACCESS_TOKEN and LINE_USER_ID env vars to send a test message',
      );
      process.exit(1);
    }
    console.log('\nSending test LINE message...');
    const message = [
      '[TEST] オルカン暴落アラート',
      '',
      `${ticker}: $${latestPrice.toFixed(2)}`,
      `45日高値: $${high45d.toFixed(2)}`,
      `下落率: -${dropPercent.toFixed(1)}%`,
    ].join('\n');
    await sendLineMessage(token, userId, message);
    console.log('Message sent successfully!');
  } else {
    console.log('\nRun with --send to send a test LINE message');
    console.log('Example: npx tsx scripts/test-local.ts --send');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
