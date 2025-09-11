"use client";

import { Badge } from "@/components/ui/badge";
import { formatEthValue, formatPercentage } from "@/lib/utils";
import { useEffect, useState } from "react";
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

interface TotalStats {
  totalLocked: string;
  totalBurned: string;
  totalLockedCount: number;
  totalBurnedCount: number;
  netLocked: string;
}

export default function StatsPieChart() {
  const [stats, setStats] = useState<TotalStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      try {
        const response = await fetch("/api/stats?type=lock");
        if (!response.ok) {
          throw new Error("Failed to fetch stats");
        }
        const data = await response.json();
        setStats(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch data");
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex-1 flex flex-col space-y-4">
        <div className="h-6 bg-muted rounded animate-pulse w-3/4"></div>
        <div className="flex-1 bg-muted rounded animate-pulse min-h-80"></div>
        <div className="pt-4 border-t space-y-2">
          <div className="h-4 bg-muted rounded animate-pulse w-1/2"></div>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-destructive font-medium">Error Loading Chart</p>
          <p className="text-destructive text-sm">
            {error || "No data available"}
          </p>
        </div>
      </div>
    );
  }

  // Convert wei to ether for calculation
  const lockedEth = parseFloat(stats.totalLocked) / 1e18;
  const burnedEth = parseFloat(stats.totalBurned) / 1e18;

  const pieData = [
    {
      name: "Locked",
      value: lockedEth,
      count: stats.totalLockedCount,
      color: "#22c55e",
    },
    {
      name: "Burned",
      value: burnedEth,
      count: stats.totalBurnedCount,
      color: "#ef4444",
    },
  ];

  const COLORS = ["#22c55e", "#ef4444"];

  const CustomTooltip = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: Array<{
      payload: {
        name: string;
        value: number;
        count: number;
      };
    }>;
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percentage = (data.value / (lockedEth + burnedEth)) * 100;
      return (
        <div className="bg-popover border border-border rounded-lg shadow-lg p-2">
          <p className="font-medium text-xs">{data.name}</p>
          <p className="text-xs">
            <span className="font-medium">
              {formatEthValue((data.value * Math.pow(10, 18)).toString())}
            </span>{" "}
            ({data.count} txs)
          </p>
          <p className="text-xs text-muted-foreground">
            {formatPercentage(percentage)} of total
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex-1 flex flex-col space-y-4">
      {/* Debug Info */}
      <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded border">
        Total data: {pieData.length} categories | Locked: {lockedEth.toFixed(2)}{" "}
        ETH, Burned: {burnedEth.toFixed(2)} ETH
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              outerRadius={120}
              fill="#8884d8"
              dataKey="value"
              label={({ name, percent }) =>
                `${name} ${(percent * 100).toFixed(0)}%`
              }
              labelLine={false}
              style={{ fontSize: "12px" }}
            >
              {pieData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: "11px" }}
              formatter={(value, entry) => {
                const payload = entry?.payload;
                return (
                  <span style={{ color: entry?.color }}>
                    {value}: {payload?.value?.toFixed(2) || "0"} ETH
                  </span>
                );
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Summary */}
      <div className="pt-4 border-t space-y-2">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-muted-foreground">Locked:</span>
              <Badge variant="secondary">{lockedEth.toFixed(2)} ETH</Badge>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-muted-foreground">Burned:</span>
              <Badge variant="destructive">{burnedEth.toFixed(2)} ETH</Badge>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Volume:</span>
              <span className="font-medium">
                {(lockedEth + burnedEth).toFixed(2)} ETH
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Net Locked:</span>
              <span className="font-medium">
                {(lockedEth - burnedEth).toFixed(2)} ETH
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
