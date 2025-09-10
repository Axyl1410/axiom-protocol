// Common type definitions for UI components
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

// Re-export types from components
export type { AvatarSize } from "../components/avatar";
