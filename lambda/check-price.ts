import { Handler } from 'aws-lambda';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { fetchPriceHistory } from './price-fetcher';
import { sendLineMessage } from './line-client';

const ssm = new SSMClient({});

let cachedToken: string | undefined;
let cachedUserId: string | undefined;

async function getSSMParam(name: string): Promise<string> {
  const result = await ssm.send(
    new GetParameterCommand({ Name: name, WithDecryption: true }),
  );
  return result.Parameter!.Value!;
}

export const handler: Handler = async () => {
  const ticker = process.env.TICKER_SYMBOL ?? 'ACWI';
  const threshold = Number(process.env.DROP_THRESHOLD_PERCENT ?? '10');
  const lookbackDays = Number(process.env.LOOKBACK_DAYS ?? '45');

  const prices = await fetchPriceHistory(ticker, lookbackDays);

  if (prices.length === 0) {
    console.log('No price data returned');
    return { statusCode: 200, body: 'No data' };
  }

  const high45d = Math.max(...prices.map((p) => p.close));
  const latestPrice = prices[prices.length - 1].close;
  const dropPercent = ((high45d - latestPrice) / high45d) * 100;

  console.log(
    JSON.stringify({
      ticker,
      high45d: high45d.toFixed(2),
      latestPrice: latestPrice.toFixed(2),
      dropPercent: dropPercent.toFixed(2),
      threshold,
      alert: dropPercent >= threshold,
    }),
  );

  if (dropPercent >= threshold) {
    if (!cachedToken) {
      cachedToken = await getSSMParam(
        process.env.LINE_CHANNEL_ACCESS_TOKEN_PARAM!,
      );
    }
    if (!cachedUserId) {
      cachedUserId = await getSSMParam(process.env.LINE_USER_ID_PARAM!);
    }

    const message = [
      '\u{1F6A8} オルカン暴落アラート \u{1F6A8}',
      '',
      `${ticker} が45日間高値から ${dropPercent.toFixed(1)}% 下落しました`,
      '',
      `\u{1F4C9} 現在値: $${latestPrice.toFixed(2)}`,
      `\u{1F4C8} 45日高値: $${high45d.toFixed(2)}`,
      `\u{1F4CA} 下落率: -${dropPercent.toFixed(1)}%`,
      '',
      `\u26A0\uFE0F アラート条件: ${threshold}%以上の下落`,
    ].join('\n');

    await sendLineMessage(cachedToken, cachedUserId, message);
    console.log('Alert sent');
  }

  return { statusCode: 200, body: 'OK' };
};
