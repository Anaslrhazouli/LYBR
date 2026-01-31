# Font Setup Instructions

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
