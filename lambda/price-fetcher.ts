export interface PricePoint {
  date: Date;
  close: number;
}

interface YahooChartResult {
  chart: {
    result: Array<{
      timestamp: number[];
      indicators: {
        quote: Array<{
          close: (number | null)[];
        }>;
      };
    }>;
    error: unknown;
  };
}

export async function fetchPriceHistory(
  ticker: string,
  lookbackDays: number,
): Promise<PricePoint[]> {
  const now = new Date();
  const period1 = new Date(now);
  period1.setDate(period1.getDate() - Math.ceil(lookbackDays * 1.5));

  const period1Unix = Math.floor(period1.getTime() / 1000);
  const period2Unix = Math.floor(now.getTime() / 1000);

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?period1=${period1Unix}&period2=${period2Unix}&interval=1d`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
    },
  });

  if (!response.ok) {
    throw new Error(
      `Yahoo Finance API error: ${response.status} ${response.statusText}`,
    );
  }

  const data = (await response.json()) as YahooChartResult;
  const result = data.chart.result?.[0];

  if (!result) {
    throw new Error('No chart data returned from Yahoo Finance');
  }

  const timestamps = result.timestamp;
  const closes = result.indicators.quote[0].close;

  const prices: PricePoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const close = closes[i];
    if (close != null) {
      prices.push({
        date: new Date(timestamps[i] * 1000),
        close,
      });
    }
  }

  return prices.slice(-lookbackDays);
}
