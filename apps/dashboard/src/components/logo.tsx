import Image from "next/image";

interface LogoProps {
  size?: number;
  className?: string;
}

export default function Logo({ size = 24, className = "" }: LogoProps) {
  return (
    <Image
      src="/icon.png"
      alt="Pione Protocol Logo"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      priority
    />
  );
}

export function LogoWithText({ size = 40 }: { size?: number }) {
  return (
    <div className="flex items-center space-x-2 sm:space-x-3">
      <Logo size={size} className="flex-shrink-0" />
      <div className="min-w-0">
        <h1 className="text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-to-r from-foreground via-primary to-chart-2 bg-clip-text text-transparent truncate">
          Pione Protocol
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
          <svg
            className="h-3 w-3 flex-shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"></polyline>
          </svg>
          <span className="hidden sm:inline">Analytics Dashboard</span>
          <span className="sm:hidden">Analytics</span>
        </p>
      </div>
    </div>
  );
}
