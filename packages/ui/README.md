# UI Package

Shared UI components for the Pione Protocol monorepo.

## Structure

```
src/
├── components/          # All UI components
│   ├── avatar/         # Avatar related components
│   │   ├── emoji-avatar.tsx
│   │   ├── emoji-avatar-for-address.ts
│   │   └── index.ts
│   ├── button/         # Button components
│   │   ├── button.tsx
│   │   └── index.ts
│   ├── card/           # Card components
│   │   ├── card.tsx
│   │   └── index.ts
│   ├── code/           # Code display components
│   │   ├── code.tsx
│   │   └── index.ts
│   └── index.ts        # Components barrel export
├── types/              # TypeScript type definitions
│   └── index.ts
├── utils/              # Utility functions
│   └── index.ts
└── index.ts            # Main entry point
```

## Usage

Import components from the main package:

```tsx
import { EmojiAvatar, Button, Card, Code } from "@repo/ui";
import type { AvatarSize } from "@repo/ui";
```

### Avatar Component

```tsx
import { EmojiAvatar, AvatarSizes } from "@repo/ui";

// Basic usage
<EmojiAvatar address="0x123..." />

// With custom size
<EmojiAvatar address="0x123..." size={48} />

// With preset size
<EmojiAvatar address="0x123..." size={AvatarSizes.lg} />
```

### Button Component

```tsx
import { Button } from "@repo/ui";

<Button appName="My App" className="custom-class">
  Click me
</Button>;
```

### Card Component

```tsx
import { Card } from "@repo/ui";

<Card title="Card Title" href="https://example.com" className="custom-class">
  Card content
</Card>;
```

### Code Component

```tsx
import { Code } from "@repo/ui";

<Code className="custom-class">const hello = "world";</Code>;
```

## Adding New Components

1. Create a new folder under `src/components/`
2. Add your component files
3. Create an `index.ts` file to export the component
4. Add the export to `src/components/index.ts`

Example structure for a new `Input` component:

```
src/components/input/
├── input.tsx
├── input.stories.tsx    # Optional: Storybook stories
├── input.test.tsx       # Optional: Tests
└── index.ts
```

## Types

Common types are exported from `src/types/index.ts`. Component-specific types should be defined in their respective files and re-exported from the types index if they need to be public.

## Utils

Utility functions are available in `src/utils/index.ts`. These include:

- `cn()` - Class name utility
- `clamp()` - Math utility

## Development

```bash
# Type checking
pnpm check-types

# Linting
pnpm lint
```
