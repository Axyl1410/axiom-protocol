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
      <CardHeader className="border-b border-border/50 bg-muted/20 relative">
        {/* Background Effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent"></div>

        <div className="relative flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <CardTitle className="text-xl font-semibold bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent">
                {title}
              </CardTitle>
              <Badge
                variant="secondary"
                className="flex items-center gap-1 px-2 py-1"
              >
                <TrendingUp className="h-3 w-3" />
                <span className="text-xs">Active</span>
              </Badge>
            </div>
            {subtitle && (
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {actions}

            {/* Default Actions */}
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <Maximize2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* Content */}
      <CardContent className="p-6 relative flex-1 flex flex-col">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-radial from-primary/20 to-transparent rounded-full -translate-y-32 translate-x-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-radial from-chart-2/20 to-transparent rounded-full translate-y-24 -translate-x-24"></div>
        </div>

        <div className="relative z-10 flex-1 flex flex-col">{children}</div>
      </CardContent>
    </Card>
  );
}
