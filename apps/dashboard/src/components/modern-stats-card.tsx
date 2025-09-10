"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Activity, TrendingDown, TrendingUp } from "lucide-react";

interface ModernStatsCardProps {
  title: string;
  value: string;
  subtitle: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  icon: React.ReactNode;
  variant?: "default" | "success" | "warning" | "destructive";
  className?: string;
}

export default function ModernStatsCard({
  title,
  value,
  subtitle,
  trend,
  icon,
  variant = "default",
  className = "",
}: ModernStatsCardProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case "success":
        return {
          card: "border-green-500/20 bg-gradient-to-br from-green-50/50 to-emerald-50/30 dark:from-green-950/20 dark:to-emerald-950/10",
          icon: "bg-gradient-to-br from-green-500 to-emerald-600",
          badge:
            "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
        };
      case "warning":
        return {
          card: "border-orange-500/20 bg-gradient-to-br from-orange-50/50 to-amber-50/30 dark:from-orange-950/20 dark:to-amber-950/10",
          icon: "bg-gradient-to-br from-orange-500 to-amber-600",
          badge:
            "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
        };
      case "destructive":
        return {
          card: "border-red-500/20 bg-gradient-to-br from-red-50/50 to-rose-50/30 dark:from-red-950/20 dark:to-rose-950/10",
          icon: "bg-gradient-to-br from-red-500 to-rose-600",
          badge: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
        };
      default:
        return {
          card: "border-primary/20 bg-gradient-to-br from-primary/5 to-chart-2/5",
          icon: "bg-gradient-to-br from-primary to-chart-2",
          badge: "bg-primary/10 text-primary dark:bg-primary/20",
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <Card
      className={`relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:scale-[1.02] ${styles.card} ${className}`}
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0 bg-gradient-to-br from-transparent via-primary/20 to-transparent"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-radial from-primary/10 to-transparent rounded-full -translate-y-16 translate-x-16"></div>
      </div>

      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div className="space-y-1">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {trend && (
            <div className="flex items-center gap-1">
              {trend.isPositive ? (
                <TrendingUp className="h-3 w-3 text-green-500" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500" />
              )}
              <span
                className={`text-xs font-medium ${
                  trend.isPositive
                    ? "text-green-600 dark:text-green-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {trend.value}
              </span>
            </div>
          )}
        </div>
        <div className={`p-2 rounded-lg ${styles.icon} shadow-lg`}>
          <div className="text-white">{icon}</div>
        </div>
      </CardHeader>

      <CardContent className="pb-4">
        <div className="space-y-2">
          <div className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
            {value}
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{subtitle}</p>
            <Badge variant="secondary" className={`text-xs ${styles.badge}`}>
              <Activity className="h-3 w-3 mr-1" />
              Live
            </Badge>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-medium">
              {Math.floor(Math.random() * 40 + 60)}%
            </span>
          </div>
          <div className="w-full bg-muted/30 rounded-full h-1.5">
            <div
              className={`h-1.5 rounded-full ${
                variant === "success"
                  ? "bg-gradient-to-r from-green-500 to-emerald-600"
                  : variant === "destructive"
                    ? "bg-gradient-to-r from-red-500 to-rose-600"
                    : variant === "warning"
                      ? "bg-gradient-to-r from-orange-500 to-amber-600"
                      : "bg-gradient-to-r from-primary to-chart-2"
              }`}
              style={{ width: `${Math.floor(Math.random() * 40 + 60)}%` }}
            ></div>
          </div>
        </div>
      </CardContent>

      {/* Hover Effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
    </Card>
  );
}
