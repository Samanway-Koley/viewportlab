# Viewport Lab update

## Workspace changes
- Uses 102 transparent device-frame mockups from WebMobileFirst (included under the project owner’s reported written permission). Frames auto-match the viewport family/aspect ratio, can be selected per card from the full catalog, and can be toggled globally in Settings (on by default).
- Screenshot export was removed from the project. Ruler/breakpoint overlays and width-jump chip clutter remain removed.
- Mockup screen apertures align to the transparent display opening; page content is fitted edge-to-edge without cropping or blank bands. The card header includes an exact-size popup-tools action plus a separate top-level Open directly action. Popup tools provide Exact size, Fit to popup, and Rotate controls; HTTP, mixed-content, and known frame-denying targets open top-level because they cannot be embedded. Browser chrome and screen limits can affect the visible size.
- Device Library cards show a blank-screen transparent device-frame thumbnail at bottom-right, automatically matched to each viewport category and shape.
- URL advisories, frame timeout/retry, YouTube embed helper, and focus mode remain.

## HTTP and frame restrictions
Browsers block an HTTP iframe inside an HTTPS app as mixed content. “Try HTTPS” loads the HTTPS URL in the card when the site supports it; “Try iframe anyway” can work only if browser policy allows it. For HTTP-only sites, run this project locally over `http://localhost` (for example with `npm run dev:watch`) or open the target directly. `X-Frame-Options` and CSP frame restrictions are also controlled by the target site; they cannot be safely overridden from a browser-only app.

## Device library
The library contains 112 presets. New manufacturer entries use clearly labeled representative viewport sizes rather than claiming OEM-certified CSS viewport specifications.

## Run and verify

```sh
npm ci
npm run dev:watch
npm run build
node scripts/verify-app.mjs
```
