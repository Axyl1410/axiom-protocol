"use client";

import { Badge } from "@/components/ui/badge";
import { formatChartValue, formatEthValue } from "@/lib/utils";
import { useEffect, useState } from "react";
import {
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

interface ChartResponse {
  chartData: ChartData[];
  totalStats: {
    totalLocked: string;
    totalBurned: string;
    totalLockedCount: number;
    totalBurnedCount: number;
    netLocked: string;
  };
}

interface MonthlyChartProps {
  type: "lock" | "burn";
}

export default function MonthlyChart({ type }: MonthlyChartProps) {
  const [data, setData] = useState<ChartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState(2025);

  useEffect(() => {
    async function fetchChartData() {
      try {
        setLoading(true);
        const response = await fetch(
          `/api/stats/chart?year=${selectedYear}&type=${type}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch chart data");
        }

        const result = await response.json();

        // The API returns {chartData: [...], totalStats: {...}}
        const chartData = result.chartData || [];

        // Use the chartData directly since it already has the correct format
        setData({
          chartData,
          totalStats: result.totalStats || {
            totalLocked: "0",
            totalBurned: "0",
            totalLockedCount: 0,
            totalBurnedCount: 0,
            netLocked: "0"
          }
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data");
      } finally {
        setLoading(false);
      }
    }

    fetchChartData();
  }, [type, selectedYear]);

  const CustomTooltip = ({ active, payload, label }: {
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
        <div className="bg-popover border border-border rounded-lg shadow-lg p-3">
          <p className="font-medium">{`${label} ${selectedYear}`}</p>
          {payload.map((entry, index: number) => (
            <p key={index} style={{ color: entry.color }}>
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
        <div className="flex items-center justify-between">
          <div className="h-6 bg-muted rounded animate-pulse w-32"></div>
          <div className="h-8 bg-muted rounded animate-pulse w-20"></div>
        </div>
        <div className="flex-1 bg-muted rounded animate-pulse min-h-80"></div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-destructive font-medium">Error Loading Chart</p>
          <p className="text-destructive text-sm">{error || "No data available"}</p>
        </div>
      </div>
    );
  }

  const color = type === "lock" ? "#22c55e" : "#ef4444";
  const dataKey = type === "lock" ? "locked" : "burned";
  const name = type === "lock" ? "Locked (ETH)" : "Burned (ETH)";

  return (
    <div className="flex-1 flex flex-col space-y-4">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div 
            className="w-3 h-3 rounded-full" 
            style={{ backgroundColor: color }}
          ></div>
          <span className="text-sm font-medium capitalize">{type} Trends</span>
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
          <LineChart data={data.chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="month"
              className="text-sm"
              tick={{ fontSize: 12 }}
            />
            <YAxis
              className="text-sm"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => formatChartValue(value)}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              name={name}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Summary */}
      <div className="pt-4 border-t">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">
            Total {type === "lock" ? "Locked" : "Burned"} ({selectedYear}):
          </span>
          <Badge 
            variant={type === "lock" ? "secondary" : "destructive"} 
            className="text-sm"
          >
            {formatEthValue(type === "lock" ? data.totalStats.totalLocked : data.totalStats.totalBurned)}
          </Badge>
        </div>
      </div>
    </div>
  );
}
