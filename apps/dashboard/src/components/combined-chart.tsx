"use client";

import { Badge } from "@/components/ui/badge";
import { formatChartValue } from "@/lib/utils";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface ChartData {
  month: string;
  locked: number;
  burned: number;
  year: number;
  monthNumber: number;
}

interface ChartDataItem {
  month: string;
  locked: number;
  burned: number;
  year: number;
  monthNumber: number;
}

interface CombinedChartProps {
  year?: number;
}

export default function CombinedChart({ year = 2025 }: CombinedChartProps) {
  const [lockData, setLockData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState(year);
  const [chartType, setChartType] = useState<"line" | "bar">("line");

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);

        // Fetch both lock and burn data
        const [lockResponse, burnResponse] = await Promise.all([
          fetch(`/api/stats/chart?year=${selectedYear}&type=lock`),
          fetch(`/api/stats/chart?year=${selectedYear}&type=burn`),
        ]);

        if (!lockResponse.ok || !burnResponse.ok) {
          throw new Error("Failed to fetch chart data");
        }

        const [lockResult, burnResult] = await Promise.all([
          lockResponse.json(),
          burnResponse.json(),
        ]);

        // The API returns {chartData: [...], totalStats: {...}}
        // We need the chartData array from each response
        const lockData = lockResult.chartData || [];
        const burnData = burnResult.chartData || [];

        // Combine the data
        const months = [
          "Jan",
          "Feb",
          "Mar",
          "Apr",
          "May",
          "Jun",
          "Jul",
          "Aug",
          "Sep",
          "Oct",
          "Nov",
          "Dec",
        ];

        const combinedData = months.map((month, index) => {
          const monthNumber = index + 1;
          const lockEntry = lockData.find(
            (item: ChartDataItem) => item.monthNumber === monthNumber
          );
          const burnEntry = burnData.find(
            (item: ChartDataItem) => item.monthNumber === monthNumber
          );

          return {
            month,
            locked: lockEntry ? lockEntry.locked : 0,
            burned: burnEntry ? burnEntry.burned : 0,
            year: selectedYear,
            monthNumber,
          };
        });

        setLockData(combinedData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [selectedYear]);

  // Calculate totals
  const totalLocked = lockData.reduce((sum, item) => sum + item.locked, 0);
  const totalBurned = lockData.reduce((sum, item) => sum + item.burned, 0);

  // Custom tooltip
  const CustomTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{
      name: string;
      value: number;
      color: string;
    }>;
    label?: string;
  }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover border border-border rounded-lg shadow-lg p-2">
          <p className="font-medium text-xs">{`${label} ${selectedYear}`}</p>
          {payload.map((entry, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-xs">
              {`${entry.name}: ${formatChartValue(entry.value)} ETH`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col space-y-4">
        <div className="h-6 bg-muted rounded animate-pulse w-3/4"></div>
        <div className="flex items-center justify-between">
          <div className="flex space-x-2">
            <div className="h-8 bg-muted rounded animate-pulse w-20"></div>
            <div className="h-8 bg-muted rounded animate-pulse w-20"></div>
          </div>
          <div className="h-8 bg-muted rounded animate-pulse w-20"></div>
        </div>
        <div className="flex-1 bg-muted rounded animate-pulse min-h-80"></div>
        <div className="pt-4 border-t space-y-2">
          <div className="grid grid-cols-3 gap-4">
            <div className="h-4 bg-muted rounded animate-pulse"></div>
            <div className="h-4 bg-muted rounded animate-pulse"></div>
            <div className="h-4 bg-muted rounded animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-destructive font-medium">Error Loading Chart</p>
          <p className="text-destructive text-sm">{error}</p>
        </div>
      </div>
    );
  }

  const ChartComponent = chartType === "line" ? LineChart : BarChart;

  // Debug: Log the data
  console.log("CombinedChart data:", lockData);
  console.log("Total locked:", totalLocked, "Total burned:", totalBurned);

  return (
    <div className="flex-1 flex flex-col space-y-4">
      {/* Debug Info */}
      <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded border">
        Data points: {lockData.length} | Sep values: locked=
        {lockData.find((d) => d.month === "Sep")?.locked}, burned=
        {lockData.find((d) => d.month === "Sep")?.burned}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex space-x-2">
          <button
            onClick={() => setChartType("line")}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              chartType === "line"
                ? "bg-primary text-primary-foreground"
                : "bg-muted hover:bg-muted/80"
            }`}
          >
            Line Chart
          </button>
          <button
            onClick={() => setChartType("bar")}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              chartType === "bar"
                ? "bg-primary text-primary-foreground"
                : "bg-muted hover:bg-muted/80"
            }`}
          >
            Bar Chart
          </button>
        </div>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="border border-border rounded px-3 py-1 bg-background text-sm"
        >
          <option value={2024}>2024</option>
          <option value={2025}>2025</option>
        </select>
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ChartComponent data={lockData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="month"
              className="text-sm"
              tick={{ fontSize: 10 }}
            />
            <YAxis
              className="text-sm"
              tick={{ fontSize: 10 }}
              tickFormatter={(value) => formatChartValue(value)}
              domain={["dataMin - 1", "dataMax + 1"]}
              allowDataOverflow={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {chartType === "line" ? (
              <>
                <Line
                  type="monotone"
                  dataKey="locked"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#22c55e" }}
                  activeDot={{ r: 5, fill: "#22c55e" }}
                  name="Locked (ETH)"
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="burned"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#ef4444" }}
                  activeDot={{ r: 5, fill: "#ef4444" }}
                  name="Burned (ETH)"
                  connectNulls={false}
                />
              </>
            ) : (
              <>
                <Bar
                  dataKey="locked"
                  fill="#22c55e"
                  name="Locked (ETH)"
                  radius={[4, 4, 0, 0]}
                  minPointSize={2}
                />
                <Bar
                  dataKey="burned"
                  fill="#ef4444"
                  name="Burned (ETH)"
                  radius={[4, 4, 0, 0]}
                  minPointSize={2}
                />
              </>
            )}
          </ChartComponent>
        </ResponsiveContainer>
      </div>

      {/* Summary */}
      <div className="pt-4 border-t space-y-2">
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Locked:</span>
            <Badge variant="secondary">
              {formatChartValue(totalLocked)} ETH
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Burned:</span>
            <Badge variant="destructive">
              {formatChartValue(totalBurned)} ETH
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Net Locked:</span>
            <Badge variant="outline">
              {formatChartValue(totalLocked - totalBurned)} ETH
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
}
