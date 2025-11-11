# AccessPilot

AccessPilot is a Manifest V3 Chrome/Edge extension that listens for natural voice/text commands, asks ChatGPT to map them to a strict intent schema, and executes safe DOM actions via an overlay + content script.

## Getting started

1. Install dependencies: 
pm install.
2. Build/watch: 
pm run dev (writes compiled assets to /dist).
3. In Chrome, open chrome://extensions, enable Developer Mode, and choose **Load unpacked** ? dist.
4. Click the extension icon ? set your OpenAI API key in the popup (or use the Options page for locale/verbosity).

## Testing on the demo page

1. Open /src/demo/demo.html in a browser tab.
2. Click the AccessPilot mic and say "Open statements".
3. Say "Filter last month".
4. Say "Pay 18.32". AccessPilot must summarise the action and wait for a Confirm/Cancel.

## Safety notes

- Never enters passwords/OTP fields. Sensitive inputs trigger a spoken warning and the action aborts.
- Money-moving intents (pay, transfer, send) always require explicit confirmation.
- All automation happens via overlay/content scripts. Target pages remain untouched.

## Scripts

- 
pm run dev – Vite build in watch mode.
- 
pm run build – type-check then build once.
- 
pm run test – Vitest unit suites.
- 
pm run lint – ESLint + Prettier rules.

## Roadmap

- OCR fallback (Tesseract hook) for text rendered to canvas.
- Local semantic retriever to better map colloquial phrases to DOM regions.
- Android companion app (AccessibilityService) using the same intent schema.