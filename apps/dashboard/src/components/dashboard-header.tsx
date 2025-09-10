"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Activity,
  BarChart3,
  Bell,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  TrendingUp,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";

interface DashboardHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export default function DashboardHeader({
  onRefresh,
  isRefreshing,
}: DashboardHeaderProps) {
  const { theme, setTheme } = useTheme();
  const [notifications] = useState(3);

  return (
    <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo & Title */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-chart-2 flex items-center justify-center shadow-lg">
                  <BarChart3 className="h-6 w-6 text-primary-foreground" />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-foreground via-primary to-chart-2 bg-clip-text text-transparent">
                  Pione Protocol
                </h1>
                <p className="text-sm text-muted-foreground flex items-center gap-1">
                  <Activity className="h-3 w-3" />
                  Analytics Dashboard
                </p>
              </div>
            </div>
          </div>

          {/* Stats Pills */}
          <div className="hidden lg:flex items-center space-x-3">
            <Badge
              variant="secondary"
              className="flex items-center gap-1.5 px-3 py-1.5"
            >
              <TrendingUp className="h-3 w-3 text-green-500" />
              <span className="text-xs font-medium">+12.5% This Month</span>
            </Badge>
            <Badge
              variant="outline"
              className="flex items-center gap-1.5 px-3 py-1.5"
            >
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium">Live Data</span>
            </Badge>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 hover:bg-muted/50"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            {/* Notifications */}
            <Button variant="outline" size="sm" className="relative">
              <Bell className="h-4 w-4" />
              {notifications > 0 && (
                <Badge
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                >
                  {notifications}
                </Badge>
              )}
            </Button>

            {/* Settings */}
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4" />
            </Button>

            {/* Theme Toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex items-center gap-2"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Secondary Info Bar */}
        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center space-x-6">
            <span className="flex items-center gap-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              API Status: Connected
            </span>
            <span>Last Update: {new Date().toLocaleTimeString()}</span>
          </div>
          <div className="hidden md:flex items-center space-x-4">
            <span>Network: Ethereum</span>
            <span>Block: #{Math.floor(Math.random() * 1000000)}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
