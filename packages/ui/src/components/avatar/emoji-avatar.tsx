import { emojiAvatarForAddress } from "./emoji-avatar-for-address";

interface EmojiAvatarProps {
  address: string;
  size?: number;
  className?: string;
}

export function EmojiAvatar({
  address,
  size = 40,
  className = "",
}: EmojiAvatarProps) {
  const avatar = emojiAvatarForAddress(address);

  // Calculate emoji size based on avatar size (roughly 60% of container)
  const emojiSize = Math.max(12, Math.floor(size * 0.6));

  return (
    <div
      className={`inline-flex items-center justify-center rounded-full ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: avatar?.color || "#9BA1A4",
        fontSize: `${emojiSize}px`,
        lineHeight: 1,
      }}
      title={`Avatar for ${address}`}
    >
      <span aria-label="wallet avatar" role="img">
        {avatar?.emoji || "🐼"}
      </span>
    </div>
  );
}

// Preset sizes for convenience
export const AvatarSizes = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 56,
  "2xl": 64,
} as const;

// Type for preset sizes
export type AvatarSize = keyof typeof AvatarSizes;

// Extended component with preset sizes
interface EmojiAvatarWithPresetsProps extends Omit<EmojiAvatarProps, "size"> {
  size?: number | AvatarSize;
}

export function EmojiAvatarWithPresets({
  size = "md",
  ...props
}: EmojiAvatarWithPresetsProps) {
  const resolvedSize = typeof size === "string" ? AvatarSizes[size] : size;

  return <EmojiAvatar {...props} size={resolvedSize} />;
}
