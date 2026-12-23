import type { WalletTransaction } from "@/store";

const periods = {
  "7D": { days: 7, points: 7 },
  "30D": { days: 30, points: 10 },
  "90D": { days: 90, points: 12 },
  "1Y": { days: 365, points: 12 },
};

export type Range = keyof typeof periods;

export function transactionDate(value: string) {
  return new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
}

export function localDay(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

export function walletPeriod(transactions: WalletTransaction[], range: Range, today: Date) {
  const { days, points } = periods[range];
  const start = localDay(today, 1 - days);
  const previousStart = localDay(start, -days);
  const end = localDay(today, 1);
  const current: WalletTransaction[] = [];
  const previous: WalletTransaction[] = [];

  // Split on local midnights so even a 23- or 25-hour day stays in one column.
  const boundary = (index: number) => localDay(start, Math.floor(index * days / points));
  const buckets = Array.from({ length: points }, (_, index) => ({
    start: boundary(index),
    end: boundary(index + 1),
    income: 0,
    expense: 0,
  }));
  for (const item of transactions) {
    const date = transactionDate(item.date);
    if (date >= start && date < end) {
      current.push(item);
      const bucket = buckets.find((point) => date < point.end)!;
      bucket[item.type] += item.amount;
    } else if (date >= previousStart && date < start) {
      previous.push(item);
    }
  }
  return { start, current, previous, buckets };
}
