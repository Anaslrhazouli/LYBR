# Font Setup Instructions

_Documentation refresh: 2026-02-18_

## Recent Pushes (2026-02-18)
- `bb348f8` includes typography-related mobile polish work.
- `07f17ed` focuses on auth/user-state reliability and does not change font setup requirements.
- Font installation and usage instructions below remain valid.

The LYBR Artist mobile app uses custom fonts:

1. **Satoshi** (body text) - https://www.fontshare.com/fonts/satoshi
2. **Kaushan Script** (display titles) - https://fonts.google.com/specimen/Kaushan+Script

## Installation Steps

1. Download the fonts from the links above
2. Place the following files in this folder:
   - `Satoshi-Regular.otf`
   - `Satoshi-Medium.otf`
   - `Satoshi-Bold.otf`
   - `KaushanScript-Regular.ttf`

3. The fonts are automatically loaded in `app/_layout.tsx` using Expo's font loading system.

## Font Usage

In your components, use the font family names:
- `fontFamily: 'Satoshi-Regular'`
- `fontFamily: 'Satoshi-Medium'`
- `fontFamily: 'Satoshi-Bold'`
- `fontFamily: 'KaushanScript-Regular'`

Or use the theme typography tokens from `src/theme/typography.ts`.
