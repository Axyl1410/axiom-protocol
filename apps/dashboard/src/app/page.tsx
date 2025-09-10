"use client";

import CombinedChart from "@/components/combined-chart";
import DashboardHeader from "@/components/dashboard-header";
import { LoadingCard } from "@/components/loading-card";
import ModernChartContainer from "@/components/modern-chart-container";
import ModernStatsCard from "@/components/modern-stats-card";
import MonthlyChart from "@/components/monthly-chart";
import StatsPieChart from "@/components/stats-pie-chart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity,
  BarChart3,
  Calendar,
  Filter,
  Flame,
  Lock,
  PieChart,
  TrendingUp,
} from "lucide-react";
import { Suspense, useState } from "react";

export default function Home() {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate refresh delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsRefreshing(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Modern Header */}
      <DashboardHeader onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      {/* Hero Section */}
      <section className="relative py-12 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-chart-2/5"></div>
        <div className="absolute inset-0">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-gradient-radial from-primary/10 to-transparent rounded-full -translate-y-48"></div>
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-gradient-radial from-chart-2/10 to-transparent rounded-full translate-y-48"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">Real-time Analytics</span>
            </div>

            <h1 className="text-5xl font-bold bg-gradient-to-r from-foreground via-primary to-chart-2 bg-clip-text text-transparent">
              Protocol Analytics
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Monitor, analyze, and track your protocol&apos;s performance with
              real-time insights and advanced analytics.
            </p>

            <div className="flex items-center justify-center gap-4 mt-8">
              <Button className="bg-gradient-to-r from-primary to-chart-2 hover:opacity-90 transition-opacity">
                <BarChart3 className="h-4 w-4 mr-2" />
                View Analytics
              </Button>
              <Button variant="outline">
                <Calendar className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="container mx-auto px-4 pb-12">
        <div className="space-y-12">
          {/* Stats Overview */}
          <section className="space-y-6 pt-8">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Key Metrics
              </h2>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="flex items-center gap-1">
                  <Activity className="h-3 w-3" />
                  Live Updates
                </Badge>
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
              </div>
            </div>

            <Suspense fallback={<LoadingCard />}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <ModernStatsCard
                  title="Total Locked"
                  value="20.00 ETH"
                  subtitle="2 transactions"
                  icon={<Lock className="h-5 w-5" />}
                  variant="success"
                  trend={{ value: "+12.5%", isPositive: true }}
                />
                <ModernStatsCard
                  title="Total Burned"
                  value="10.00 ETH"
                  subtitle="1 transaction"
                  icon={<Flame className="h-5 w-5" />}
                  variant="destructive"
                  trend={{ value: "+8.2%", isPositive: true }}
                />
                <ModernStatsCard
                  title="Net Locked"
                  value="10.00 ETH"
                  subtitle="Locked - Burned"
                  icon={<TrendingUp className="h-5 w-5" />}
                  variant="default"
                  trend={{ value: "+4.3%", isPositive: true }}
                />
                <ModernStatsCard
                  title="Total Transactions"
                  value="3"
                  subtitle="All operations"
                  icon={<Activity className="h-5 w-5" />}
                  variant="warning"
                  trend={{ value: "+15.7%", isPositive: true }}
                />
              </div>
            </Suspense>
          </section>

          {/* Main Analytics */}
          <section className="space-y-6">
            <h2 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
              Analytics Dashboard
            </h2>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 auto-rows-fr">
              {/* Combined Chart - Takes 2 columns */}
              <div className="xl:col-span-2 h-full">
                <Suspense fallback={<LoadingCard />}>
                  <ModernChartContainer
                    title="Lock vs Burn Comparison"
                    subtitle="Real-time comparison of locked and burned tokens"
                    variant="gradient"
                    isLoading={isRefreshing}
                    className="h-full"
                  >
                    <CombinedChart />
                  </ModernChartContainer>
                </Suspense>
              </div>

              {/* Pie Chart - Takes 1 column */}
              <div className="xl:col-span-1 h-full">
                <Suspense fallback={<LoadingCard />}>
                  <ModernChartContainer
                    title="Distribution"
                    subtitle="Token allocation overview"
                    variant="glass"
                    isLoading={isRefreshing}
                    className="h-full"
                  >
                    <StatsPieChart />
                  </ModernChartContainer>
                </Suspense>
              </div>
            </div>
          </section>

          {/* Monthly Trends */}
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                Monthly Trends
              </h2>
              <Badge variant="secondary" className="flex items-center gap-1">
                <PieChart className="h-3 w-3" />
                Detailed Analysis
              </Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 auto-rows-fr">
              <div className="h-full">
                <Suspense fallback={<LoadingCard />}>
                  <ModernChartContainer
                    title="Monthly Locked"
                    subtitle="Tokens locked by month"
                    variant="default"
                    isLoading={isRefreshing}
                    className="h-full"
                  >
                    <MonthlyChart type="lock" />
                  </ModernChartContainer>
                </Suspense>
              </div>

              <div className="h-full">
                <Suspense fallback={<LoadingCard />}>
                  <ModernChartContainer
                    title="Monthly Burned"
                    subtitle="Tokens burned by month"
                    variant="default"
                    isLoading={isRefreshing}
                    className="h-full"
                  >
                    <MonthlyChart type="burn" />
                  </ModernChartContainer>
                </Suspense>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
