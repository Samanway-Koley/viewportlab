<div align="center">

<img src="./public/logo.png" alt="Viewport Lab logo" width="120" />

# Viewport Lab

**A free, private, browser-based responsive website tester.**

Preview one URL at exact mobile, tablet and desktop CSS viewport sizes, side by side inside realistic device frames, and catch layout breaks before your visitors do.

[**Live Demo**](https://samanway-koley.github.io/viewportlab/)

![Built with Vite](https://img.shields.io/badge/built%20with-Vite-646CFF?logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Privacy](https://img.shields.io/badge/privacy-100%25%20local-2ea44f)
![Price](https://img.shields.io/badge/price-free-blue)

</div>

---

<div align="center">

<a href="#overview"><img src="https://img.shields.io/badge/Overview-18181B?style=for-the-badge" height="19" alt="Overview"></a>&nbsp;&hairsp;
<a href="#features"><img src="https://img.shields.io/badge/Features-6366F1?style=for-the-badge" height="19" alt="Features"></a>&nbsp;&hairsp;
<a href="#how-it-works"><img src="https://img.shields.io/badge/How%20It%20Works-0EA5E9?style=for-the-badge" height="19" alt="How It Works"></a>&nbsp;&hairsp;
<a href="#privacy"><img src="https://img.shields.io/badge/Privacy-16A34A?style=for-the-badge" height="19" alt="Privacy"></a><br>
<a href="#getting-started"><img src="https://img.shields.io/badge/Get%20Started-F59E0B?style=for-the-badge" height="19" alt="Get Started"></a>&nbsp;&hairsp;
<a href="#usage-guide"><img src="https://img.shields.io/badge/Usage%20Guide-EC4899?style=for-the-badge" height="19" alt="Usage Guide"></a>&nbsp;&hairsp;
<a href="#known-limitations"><img src="https://img.shields.io/badge/Limitations-EF4444?style=for-the-badge" height="19" alt="Limitations"></a>&nbsp;&hairsp;
<a href="#author"><img src="https://img.shields.io/badge/Author-8B5CF6?style=for-the-badge" height="19" alt="Author"></a>

</div>

---

<img width="2867" height="1369" alt="image" src="https://github.com/user-attachments/assets/4cdca7a5-8c1e-4e72-ace2-ac102f33e01f" />


## Overview

Viewport Lab is a responsive website testing workspace that runs entirely in your browser. Enter any URL and see how it renders across many exact CSS viewport sizes **at the same time**, from watches and 320px phones up to 5K and ultrawide monitors.

Instead of dragging your browser window around, juggling real devices or relying on a single device emulator, you get one organised workspace where every breakpoint is visible at once.

There is no account to create, nothing you have to install, and no server collecting your data.

## Why Viewport Lab

| Problem | How Viewport Lab helps |
| --- | --- |
| Resizing a browser window is slow and imprecise | Every viewport is rendered at its exact CSS width and height |
| Checking one device at a time hides layout bugs | Compare many devices side by side in a single view |
| Plain rectangles are hard to present to clients | Show previews inside transparent device-frame mockups |
| Bugs hide between common device widths | Generate width sweeps and breakpoint boundary (±1px) test sets |
| Test setups are lost between sessions | Workspaces are saved locally and restored |
| Sharing a test setup with a teammate is awkward | Generate a shareable configuration link or export JSON |
| Some sites refuse to load in iframes | Open the site directly in a device-sized window instead |
| Many testing tools require sign-up and upload your data | No account, and project data stays in your browser |

## Features

### Device Library

- **112 device presets** across phones, foldables, tablets, laptops, desktops, TVs, wearables and breakpoints.
- Wide size coverage: from **watch-sized screens** and **320px phones** through to **5K displays and ultrawide monitors**.
- **Search, filter and sort** by category, manufacturer, orientation, resolution class and size.
- **Device-frame thumbnails** on library cards, matched to each viewport's category and shape.
- Presets are defined in **CSS viewport dimensions**, which is what responsive layouts actually respond to. Some manufacturer entries are representative sizes, not OEM-certified specifications.

### Device Frame Mockups

- **102 transparent device frames** for phones, foldables, tablets, laptops, monitors and watches.
- Frames are **matched automatically** to each viewport's device family and aspect ratio, and you can **pick a different model** for any card.
- Page content is fitted edge to edge inside the screen opening. Where no mockup fits the shape, a CSS-drawn frame is used instead.
- Frames are on by default and can be **turned off globally** in Settings.

### Custom Viewports

- Define any **custom width and height** to test a specific breakpoint or an unusual screen.
- **Edit dimensions**, **rotate** or **restore** the original size directly on a preview card.

### Breakpoint Tools

- **Width Sweep:** step through a range of widths to catch awkward in-between layouts.
- **Boundary Audit:** enter your breakpoints and test each one at **±1px**.
- **Common CSS Widths:** add standard widths from 320px to 3440px in one go.
- **Copy CSS `@media` rule** from any preview card.

### Device Collections

- Group devices into **reusable collections** (for example "Phones", "Tablets" or "Client Project X").
- Start with the built-in **Mobile QA**, **Tablet QA**, **Desktop QA** and **Client Review Trio** sets.
- Load a full set of viewports in one step instead of re-adding devices each time.

### Workspace Layouts

Choose the layout that fits how many viewports you are testing:

- **Grid**: balanced overview of many devices at once.
- **Strip**: devices in a single scrolling row, useful for comparing widths progressively.
- **Focus**: one large preview with a viewport switcher.
- **Compact**: fit more viewports on screen with a denser arrangement.

Previews can be scaled with **Auto-fit** or a **manual zoom**. The CSS viewport inside the frame stays exact.

### Pop-out Windows

- **Popup tools:** open a viewport in its own window with **Exact size**, **Fit to popup** and **Rotate** controls.
- **Open directly:** load the site as a top-level page in a device-sized window, for websites that block iframe embedding.
- HTTP addresses and sites known to refuse framing are opened directly automatically.

### Loading Help

- **URL advisories** for HTTP, localhost, private network and frame-blocking sites.
- **Timeout detection and retry** for frames that do not finish loading.
- **YouTube embed helper** for YouTube links.
- **Standard** and **Compatible** frame sandbox modes.

### Performance Controls

- **Offscreen previews are paused** to save memory, and any card can be paused manually.
- A **live-frame warning** (adjustable threshold) lets you keep only the first six frames running.

### Saved Workspaces

- Save your tested URL, selected devices and layout as a **workspace**.
- Rename, duplicate, delete and import saved workspaces.
- Workspaces are stored in your browser's **local storage**, so they persist between visits.

### Sharing and Export

- **Shareable configuration links** let you send someone your exact setup.
- **JSON export and import** lets you move a workspace between browsers or keep it in version control.
- **Full backup export** downloads all workspaces, collections, custom presets and preferences.

### Interface

- **Light, Dark and System** themes, plus a **reduce motion** option.
- **Command palette** (`Ctrl+K` / `⌘K`) to search devices, pages, workspaces and commands.
- **Installable as an app**, with an offline copy of the interface (testing a remote site still needs a connection).
- Fast, lightweight, and fully client-side.

## How It Works

1. You enter a URL.
2. Viewport Lab renders that URL inside frames sized to each selected device's CSS viewport.
3. A matching device mockup is placed around each preview.
4. All frames are arranged in the layout you choose, so you can compare them together.
5. For sites that disallow embedding, you can open the page directly in a device-sized window.
6. Your configuration is saved locally and can be shared or exported whenever you need.

Everything happens in your browser. There is no backend.

## Privacy

Viewport Lab is private by design.

- **No account** or sign-up required.
- Tested URLs, viewports and saved workspaces stay in your browser's **local storage**.
- The free tool **never sends project data to a server**. The sites you test are loaded by your browser as usual.
- **Recent URL history** (up to 8 entries) is kept locally and can be cleared or turned off in Settings.
- **Clear all local data** at any time from Settings.

## Getting Started

### Use it online

Open **<https://samanway-koley.github.io/viewportlab/>**, paste a URL, choose your devices, and start testing.

### Run locally

**Prerequisites:** [Node.js](https://nodejs.org/) (LTS recommended) and npm.

```bash
# 1. Clone the repository
git clone https://github.com/Samanway-Koley/viewportlab.git
cd viewportlab

# 2. Install dependencies
npm ci

# 3. Start the development server
npm run dev:watch
```

Open the local address printed in your terminal, including the `/viewportlab/` path (usually `http://localhost:5173/viewportlab/`).

### Build and verify

```bash
npm run build                  # outputs the production bundle to dist/
node scripts/verify-app.mjs    # runs the app checks
```

## Usage Guide

1. **Enter a URL** in the address field.
2. **Select devices** from the 112 presets, add a custom width and height, or generate a set with the breakpoint tools.
3. **Save a collection** if you want to reuse the same set of devices later.
4. **Pick a layout**: grid, strip, focus or compact.
5. **Choose a device mockup** from a card's menu if you want a different frame.
6. **Open directly** if a site will not load inside the workspace.
7. **Save your workspace**, copy a **shareable link**, or **export JSON** to keep a backup.

### Tips

- Start with the **grid** layout for a broad overview, then switch to **focus** to debug one device.
- Use **Boundary Audit** to test the widths just above and below your CSS breakpoints.
- Use **collections** to keep separate device sets for different projects.
- To test an HTTP-only site, run Viewport Lab locally with `npm run dev:watch`.

## Deployment

The live site is hosted on **GitHub Pages** at <https://samanway-koley.github.io/viewportlab/>. The included GitHub Actions workflow builds, verifies and deploys the app on every push to `main`.

The app is fully static, so it can also be hosted elsewhere by serving the contents of `dist/`. The build expects to be served from `/viewportlab/`, so change `base` in `vite.config.ts` if your path is different.

## Known Limitations

- **Embedding restrictions:** some websites block iframe embedding through `X-Frame-Options` or a `Content-Security-Policy` `frame-ancestors` rule. For these sites, use **Open directly**.
- **HTTP sites:** browsers block HTTP pages inside the HTTPS app. Use the site's HTTPS address, open it directly, or run Viewport Lab locally.
- **Window sizes:** browser toolbars and your screen size limit how exact a pop-out window can be.
- **Mockup fitting:** content may be stretched slightly when a mockup's screen shape differs from the viewport.
- **Mockup choice:** a manually selected frame is not kept in saved workspaces, share links or after a page reload.
- **Share link length:** very large setups exceed the link limit; export JSON instead.
- **Emulation scope:** Viewport Lab tests **CSS viewport sizes**. It does not emulate a device's user agent, touch events, pixel ratio or browser-specific rendering quirks. Use real devices for final verification.
- **JavaScript required:** the workspace needs JavaScript enabled.

## Browser Support

Works in modern evergreen browsers: Chrome, Edge, Firefox and Safari.


## Credits

Device-frame mockups are from the [WebMobileFirst mockup library](https://www.webmobilefirst.com/mockups/), used with permission. See [`public/mockups/ASSET-NOTES.md`](./public/mockups/ASSET-NOTES.md) for usage terms.

## Author

**Samanway Koley**

[![GitHub](https://img.shields.io/badge/GitHub-Samanway--Koley-181717?logo=github&logoColor=white)](https://github.com/Samanway-Koley)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/samanway-koley)
[![Email](https://img.shields.io/badge/Email-Contact-D14836?logo=gmail&logoColor=white)](mailto:samanway.koley@gmail.com)

---
