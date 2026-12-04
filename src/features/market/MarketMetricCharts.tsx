import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { PerformanceValue } from "../../components/ui/PerformanceValue";
import { observedChange, performanceColors, performanceTone } from "../../lib/performance";
import { formatValue, type Quote } from "./market-data";

import { historyAxis, historyTimeline, type HistoricalPoint, type TimelineKey, type TimelinePoint } from "./history-axis";

const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 3 });
const quantity = new Intl.NumberFormat("pt-BR");

function ChartEmpty({ children }: { children: string }) {
  return <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{children}</p>;
}

function Timeline({ label, metric, points, color, axisTime, ticks, dateLabel, format, filled }: {
  label: string;
  metric: TimelineKey;
  points: TimelinePoint[];
  color: string;
  filled?: boolean;
  ticks: number[];
  axisTime: (value: number) => string;
  dateLabel: (value: number) => string;
  format: (value: number) => string;
}) {
  const count = points.filter((point) => point[metric] !== null).length;
  const onlyTime = points.length === 1 ? points[0].time : null;
  const Chart = filled ? AreaChart : LineChart;
  return <article className="min-w-0 space-y-2 rounded-xl border border-slate-200 p-3 sm:p-4">
    <h3 className="font-semibold text-slate-950">{label}</h3>
    {count === 0 ? <ChartEmpty>Sem observações desta métrica no período.</ChartEmpty> : <>
      {count === 1 && <p className="text-xs text-slate-600">Um ponto disponível neste período.</p>}
      <div className={filled ? "h-72 min-w-0 max-w-full overflow-x-clip sm:h-96" : "h-56 min-w-0 max-w-full overflow-x-clip"} role="group" aria-label={`Gráfico de ${label.toLocaleLowerCase("pt-BR")}`}>
        <ResponsiveContainer>
          <Chart data={points} accessibilityLayer>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis type="number" scale="time" dataKey="time"
              domain={onlyTime === null ? ["dataMin", "dataMax"] : [onlyTime - 1, onlyTime + 1]}
              ticks={ticks} tickFormatter={axisTime} minTickGap={24} />
            <YAxis width={65} domain={["auto", "auto"]} tickFormatter={(value: number) => compact.format(value)} />
            <Tooltip labelFormatter={(value) => dateLabel(Number(value))} formatter={(value) => format(Number(value))} />
            {filled ? <Area type="linear" dataKey={metric} name={label} stroke={color} fill={color} fillOpacity={0.12}
              strokeWidth={2} dot={count <= 15 || points.some((point) => point.value === null)} connectNulls={false} isAnimationActive={false} /> :
              <Line type="linear" dataKey={metric} name={label} stroke={color} strokeWidth={2}
                dot={count <= 15 || points.some((point) => point.value === null)} connectNulls={false} isAnimationActive={false} />}
          </Chart>
        </ResponsiveContainer>
      </div>
      <details className="text-xs text-slate-600">
        <summary className="min-h-9 cursor-pointer py-2">Últimas observações exibidas</summary>
        <dl className="space-y-1">{points.filter((point) => point[metric] !== null).slice(-5).reverse().map((point) =>
          <div key={point.time} className="flex flex-wrap justify-between gap-1"><dt>{dateLabel(point.time)}</dt><dd>{format(point[metric]!)}</dd></div>)}
        </dl>
      </details>
    </>}
  </article>;
}

export function MarketMetricCharts({ quote, observations, granularity, dateLabel }: {
  quote: Pick<Quote, "source" | "category" | "unit">;
  observations: HistoricalPoint[];
  granularity?: string | null;
  dateLabel: (value: number) => string;
}) {
  const indicator = quote.category === "indicator";
  const points = historyTimeline(observations, granularity);
  const timeline = { points, ...historyAxis(points.filter((point) => point.value !== null).map((point) => point.time), indicator), dateLabel };
  const price = (value: number | undefined) => formatValue(value, quote.unit);
  const periodChange = observedChange(observations[0]?.value, observations.at(-1)?.value, observations.length);

  return <div className="space-y-4">
    {observations.length > 0 && <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <p>Primeiro ponto <strong>{price(observations[0]?.value)}</strong></p>
      <p>Último ponto <strong>{price(observations.at(-1)?.value)}</strong></p>
      <p>Variação entre os pontos <PerformanceValue value={periodChange} /></p>
    </div>}
    <Timeline {...timeline} label={indicator ? "Evolução do indicador" : "Histórico de preços"} metric="value" format={price}
      color={performanceColors[performanceTone(periodChange)]} filled />
    {points.some((point) => point.value === null) && <p className="text-xs text-slate-600">Interrupções na linha indicam intervalos sem observações disponíveis.</p>}
    {points.some((point) => point.volume !== null || point.marketCap !== null) && <details className="rounded-xl border border-slate-200 p-3">
      <summary className="min-h-10 cursor-pointer py-2 font-semibold">Histórico de volume e capitalização</summary>
      <div className="grid gap-3 lg:grid-cols-2">
        {points.some((point) => point.volume !== null) && <Timeline {...timeline}
          label={quote.source === "CoinCap" ? "Volume em 24h (USD)" : "Volume negociado (unidades)"}
          metric="volume" format={quote.source === "CoinCap" ? (value) => formatValue(value, "USD") : (value) => quantity.format(value)}
          color={performanceColors.neutral} />}
        {points.some((point) => point.marketCap !== null) && <Timeline {...timeline} label="Capitalização de mercado"
          metric="marketCap" format={price} color={performanceColors.neutral} />}
      </div>
    </details>}
  </div>;
}
