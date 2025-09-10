import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function LoadingCard() {
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
      <CardHeader className="space-y-3">
        <div className="h-5 bg-muted rounded animate-pulse"></div>
        <div className="h-4 bg-muted/70 rounded w-3/4 animate-pulse"></div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="h-8 bg-muted rounded animate-pulse"></div>
        <div className="h-32 bg-muted/50 rounded animate-pulse"></div>
        <div className="flex space-x-2">
          <div className="h-4 bg-muted/70 rounded flex-1 animate-pulse"></div>
          <div className="h-4 bg-muted/70 rounded flex-1 animate-pulse"></div>
        </div>
      </CardContent>
    </Card>
  );
}

export function LoadingStats() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[...Array(4)].map((_, i) => (
        <Card key={i} className="relative overflow-hidden">
          <div
            className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent"
            style={{ animationDelay: `${i * 0.1}s` }}
          ></div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="space-y-2">
              <div className="h-4 bg-muted rounded w-24 animate-pulse"></div>
              <div className="h-3 bg-muted/70 rounded w-16 animate-pulse"></div>
            </div>
            <div className="w-10 h-10 bg-muted rounded-lg animate-pulse"></div>
          </CardHeader>
          <CardContent>
            <div className="h-8 bg-muted rounded w-20 animate-pulse mb-2"></div>
            <div className="h-3 bg-muted/70 rounded w-32 animate-pulse"></div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
