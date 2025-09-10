"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart3,
  Download,
  Maximize2,
  MoreHorizontal,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { ReactNode } from "react";

interface ModernChartContainerProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  isLoading?: boolean;
  error?: string;
  className?: string;
  variant?: "default" | "gradient" | "glass";
}

export default function ModernChartContainer({
  title,
  subtitle,
  children,
  actions,
  isLoading = false,
  error,
  className = "",
  variant = "default",
}: ModernChartContainerProps) {
  const getVariantStyles = () => {
    switch (variant) {
      case "gradient":
        return "bg-gradient-to-br from-card/80 to-primary/5 border-primary/20 shadow-xl";
      case "glass":
        return "bg-card/60 backdrop-blur-xl border-border/50 shadow-2xl";
      default:
        return "bg-card border-border shadow-lg";
    }
  };

  if (error) {
    return (
      <Card className={`${getVariantStyles()} ${className} flex flex-col`}>
        <CardContent className="flex items-center justify-center flex-1 min-h-64">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <BarChart3 className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">
                Failed to load chart
              </h3>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
            </div>
            <Button variant="outline" size="sm" className="mt-3">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={`relative overflow-hidden transition-all duration-300 hover:shadow-xl flex flex-col ${getVariantStyles()} ${className}`}
    >
      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-background/50 backdrop-blur-sm z-10 flex items-center justify-center">
          <div className="flex items-center space-x-3">
            <RefreshCw className="h-5 w-5 animate-spin text-primary" />
            <span className="text-sm font-medium">Loading chart data...</span>
          </div>
        </div>
      )}

      {/* Header */}
      <CardHeader className="border-b border-border/50 bg-muted/20 relative pb-3 sm:pb-4">
        {/* Background Effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent"></div>

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-0">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <CardTitle className="text-lg sm:text-xl font-semibold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent truncate">
                {title}
              </CardTitle>
              <Badge
                variant="secondary"
                className="flex items-center gap-1 px-2 py-1 self-start sm:self-auto"
              >
                <TrendingUp className="h-3 w-3" />
                <span className="text-xs">Active</span>
              </Badge>
            </div>
            {subtitle && (
              <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                {subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-1 sm:space-x-2 flex-shrink-0">
            {actions}

            {/* Default Actions */}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hidden sm:flex"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hidden sm:flex"
            >
              <Maximize2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* Content */}
      <CardContent className="p-3 sm:p-4 lg:p-6 relative flex-1 flex flex-col">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 right-0 w-32 h-32 sm:w-64 sm:h-64 bg-gradient-radial from-primary/20 to-transparent rounded-full -translate-y-16 translate-x-16 sm:-translate-y-32 sm:translate-x-32"></div>
          <div className="absolute bottom-0 left-0 w-24 h-24 sm:w-48 sm:h-48 bg-gradient-radial from-chart-2/20 to-transparent rounded-full translate-y-12 -translate-x-12 sm:translate-y-24 sm:-translate-x-24"></div>
        </div>

        <div className="relative z-10 flex-1 flex flex-col min-h-0">
          {children}
        </div>
      </CardContent>
    </Card>
  );
}
