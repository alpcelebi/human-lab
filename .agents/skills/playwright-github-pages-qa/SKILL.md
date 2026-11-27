---
name: playwright-github-pages-qa
description: Automated browser testing, responsive viewport verification, Lighthouse measurement, and GitHub Pages static-hosting validation for Human Lab.
---

# Playwright & GitHub Pages QA

## 1. Static Hosting & GitHub Pages Verification
- Ensure `vite.config.ts` supports `VITE_BASE_PATH` (default `./`) and uses `HashRouter` so refreshing any route on GitHub Pages never triggers a 404.
- Validate subpath build via `VITE_BASE_PATH=/human-lab/ npm run build` and verify `dist/index.html` references `/human-lab/assets/...` and `./` assets cleanly without absolute root `/` leaks.
- Include `.github/workflows/deploy.yml` using `actions/checkout@v4`, `actions/setup-node@v4`, `npm ci`, `npm run typecheck`, `npm run test:unit`, `npm run build` with `VITE_BASE_PATH="/${{ github.event.repository.name }}/"`, and `actions/deploy-pages@v4`.

## 2. Multi-Viewport Responsive Validation
Test and verify `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow) at all 8 target widths:
- Mobile: `320px`, `360px`, `390px`, `430px`
- Tablet: `768px`, `1024px`
- Desktop: `1440px`, `1920px`

Capture screenshots at minimum for `320px`, `390px`, `768px`, and `1440px`, and always distinguish emulated browser viewports from physical device testing in reports.

## 3. Mandatory Functional E2E Coverage
- Zero `console.error` and zero `pageerror` events across full navigation.
- Homepage load, Daily Challenge card, Stats empty state, all 6 challenges playable end-to-end.
- Reaction Time premature click detection + 5-attempt completion.
- Wrong answer / wrong tile handling in Visual Memory, Attention, Math Speed, Color Challenge.
- Restart mid-game + navigate away mid-game (verify no lingering timers or errors).
- LocalStorage persistence across `page.reload()`.
- EN <-> TR localization switching and Dark <-> Light theme switching (`<meta name="color-scheme">`).
- PNG Result Card generation and Share/Clipboard fallback + Stats Reset native `<dialog>` confirmation.

## 4. Performance & Accessibility Audit
- Run `npx lighthouse` against the built preview server using local headless Chrome when available, and record exact measured scores (never estimate or fabricate).
- Check keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`), accessible labels, and contrast.
