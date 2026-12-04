export type Quote = {
  source: string;
  symbol: string;
  unit: string;
  value: number;
  observedAt: string;
  fetchedAt: string;
  stale: boolean;
  providerUnavailable: boolean;
  volume: number | null;
  name?: string | null;
  category?: string | null;
  logoUrl?: string | null;
  marketCap?: number | null;
  change24HoursPercent: number | null;
  change7DaysPercent: number | null;
  change30DaysPercent: number | null;
  change90DaysPercent?: number | null;
  change365DaysPercent?: number | null;
};

export type MarketPeriod = "24h" | "7d" | "30d" | "90d" | "1y";
export type MarketSort = "rising" | "falling" | "volume" | "name" | "price";

export const marketPeriods = [
  { id: "24h", label: "24h", field: "change24HoursPercent" },
  { id: "7d", label: "7 dias", field: "change7DaysPercent" },
  { id: "30d", label: "30 dias", field: "change30DaysPercent" },
  { id: "90d", label: "90 dias", field: "change90DaysPercent" },
  { id: "1y", label: "1 ano", field: "change365DaysPercent" },
] as const;

export const categories: Record<string, string> = {
  crypto: "Criptomoedas", stock: "Ações", etf: "ETFs", fii: "FIIs", fund: "Fundos",
  fixedIncome: "Renda fixa", indicator: "Indicadores",
};

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 10 });
const currencies = Object.fromEntries(["BRL", "USD"].map((currency) => [currency, {
  regular: new Intl.NumberFormat("pt-BR", { style: "currency", currency }),
  small: new Intl.NumberFormat("pt-BR", { style: "currency", currency, minimumFractionDigits: 2, maximumSignificantDigits: 4 }),
}]));
const percent = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2, signDisplay: "exceptZero" });
const datetime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo",
});
const day = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "UTC" });

const month = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "UTC" });

export const quoteKey = (quote: Pick<Quote, "source" | "symbol">) => JSON.stringify([quote.source, quote.symbol]);
export const assetName = (quote: Pick<Quote, "name" | "symbol">) => quote.name || quote.symbol;
export const quoteDate = (quote: Pick<Quote, "category" | "unit" | "observedAt">) => quote.category === "indicator" ? (quote.unit === "PCT_AM" ? month : day).format(new Date(quote.observedAt)) : formatTime(quote.observedAt);
export const formatTime = (value: string | number) => datetime.format(new Date(value));
export const formatValue = (value: number | null | undefined, unit: string) =>
  value == null ? "Indisponível" : unit === "PCT_AA"
    ? `${number.format(value)}% a.a.`
    : unit === "PCT_AM" ? `${number.format(value)}% no mês` : unit === "BRL" || unit === "USD"
      ? (value !== 0 && Math.abs(value) < 0.01 ? currencies[unit].small : currencies[unit].regular).format(value) : `${unit} ${number.format(value)}`;
export const formatVolume = (quote: Pick<Quote, "source" | "volume">) => quote.volume == null ? "Indisponível" :
  quote.source === "CoinCap" ? formatValue(quote.volume, "USD") : number.format(quote.volume);
export const formatChange = (change: number | null | undefined) =>
  change == null ? "Indisponível" : `${percent.format(change)}%`;


export function movement(quote: Quote, period: MarketPeriod) {
  const field = marketPeriods.find((item) => item.id === period)!.field;
  return quote.stale || quote.providerUnavailable ? null : quote[field] ?? null;
}

export function orderQuotes(quotes: Quote[], sort: MarketSort, period: MarketPeriod) {
  function compareValue(a: number | null, b: number | null, direction: number) {
    if (a == null) return b == null ? 0 : 1;
    if (b == null) return -1;
    return (a - b) * direction;
  }
  return [...quotes].sort((a, b) => {
    const names = assetName(a).localeCompare(assetName(b), "pt-BR") || a.symbol.localeCompare(b.symbol);
    const current = Number(a.stale || a.providerUnavailable) - Number(b.stale || b.providerUnavailable);
    if (sort === "name") return names;
    if (sort === "price") return a.unit.localeCompare(b.unit) || current || b.value - a.value || names;
    if (sort === "volume") return a.source.localeCompare(b.source) || current || compareValue(a.volume, b.volume, -1) || names;
    return compareValue(movement(a, period), movement(b, period), sort === "rising" ? -1 : 1) || names;
  });
}

export function marketBreadth(quotes: Quote[], period: MarketPeriod) {
  const counts = { rising: 0, falling: 0, flat: 0, unavailable: 0 };
  for (const quote of quotes) {
    if (quote.category === "indicator") continue;
    const change = movement(quote, period);
    if (change == null) counts.unavailable++;
    else if (change > 0) counts.rising++;
    else if (change < 0) counts.falling++;
    else counts.flat++;
  }
  return counts;
}
