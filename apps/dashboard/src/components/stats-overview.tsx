"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatEthValue, formatLargeNumber } from "@/lib/utils";
import { useEffect, useState } from "react";

interface TotalStats {
  totalLocked: string;
  totalBurned: string;
  totalLockedCount: number;
  totalBurnedCount: number;
  netLocked: string;
}

export default function StatsOverview() {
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-red-500">Error: {error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Locked</CardTitle>
          <Badge variant="secondary">ETH</Badge>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {formatEthValue(stats.totalLocked)}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatLargeNumber(stats.totalLockedCount)} transactions
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Burned</CardTitle>
          <Badge variant="destructive">ETH</Badge>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {formatEthValue(stats.totalBurned)}
          </div>
          <p className="text-xs text-muted-foreground">
            {formatLargeNumber(stats.totalBurnedCount)} transactions
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Net Locked</CardTitle>
          <Badge variant="outline">ETH</Badge>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {formatEthValue(stats.netLocked)}
          </div>
          <p className="text-xs text-muted-foreground">Locked - Burned</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Total Transactions
          </CardTitle>
          <Badge variant="secondary">#</Badge>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {formatLargeNumber(stats.totalLockedCount + stats.totalBurnedCount)}
          </div>
          <p className="text-xs text-muted-foreground">All operations</p>
        </CardContent>
      </Card>
    </div>
  );
}
