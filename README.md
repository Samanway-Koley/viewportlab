<div align="center">

<img src="./public/logo.png" alt="Viewport Lab logo" width="120" />

# Viewport Lab

**A free, private, browser-based responsive website tester.**

Preview one URL at exact mobile, tablet and desktop CSS viewport sizes, side by side, and catch layout breaks before your visitors do.

[**Live Demo**](https://samanway-koley.github.io/viewportlab/)

![Built with Vite](https://img.shields.io/badge/built%20with-Vite-646CFF?logo=vite&logoColor=white)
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

## Overview

Viewport Lab is a responsive website testing workspace that runs entirely in your browser. Enter any URL and see how it renders across many exact CSS viewport sizes **at the same time**, from 320px phones up to 5K and ultrawide monitors.

Instead of dragging your browser window around, juggling real devices or relying on a single device emulator, you get one organised workspace where every breakpoint is visible at once.

There is no account to create, nothing to install, and no server collecting your data.

## Why Viewport Lab

| Problem | How Viewport Lab helps |
| --- | --- |
| Resizing a browser window is slow and imprecise | Every viewport is rendered at its exact CSS width and height |
| Checking one device at a time hides layout bugs | Compare many devices side by side in a single view |
| Test setups are lost between sessions | Workspaces are saved locally and restored |
| Sharing a test setup with a teammate is awkward | Generate a shareable configuration link or export JSON |
| Some sites refuse to load in iframes | Open device-sized pop-out windows instead |
| Many testing tools require sign-up and upload your data | No account, and project data never leaves your browser |

## Features

### Device Library

- **85 device presets** covering verified and generic devices.
- Wide size coverage: **320px phones** through tablets, laptops, desktops, **5K displays and ultrawide monitors**.
- Presets use accurate **CSS viewport dimensions**, which is what responsive layouts actually respond to.

### Custom Viewports

- Define any **custom width and height** to test a specific breakpoint or an unusual screen.
- Ideal for checking the exact pixel values where your media queries change.

### Device Collections

- Group devices into **reusable collections** (for example "Phones", "Tablets" or "Client Project X").
- Load a full set of viewports in one step instead of re-adding devices each time.

### Workspace Layouts

Choose the layout that fits how many viewports you are testing:

- **Grid**: balanced overview of many devices at once.
- **Strip**: devices in a single scrolling row, useful for comparing widths progressively.
- **Focus**: concentrate on one viewport in detail.
- **Compact**: fit more viewports on screen with a denser arrangement.

### Pop-out Windows

- Open any viewport in a **device-sized pop-out window**.
- Designed for websites that block being embedded in an iframe, so you can still test them at the correct dimensions.

### Saved Workspaces

- Save your tested URL, selected devices and layout as a **workspace**.
- Workspaces are stored in your browser's **local storage**, so they persist between visits.

### Sharing and Export

- **Shareable configuration links** let you send someone your exact setup.
- **JSON export** lets you back up a workspace, move it between browsers, or keep it in version control.

### Interface

- Respects your system **light and dark** colour scheme.
- Installable-friendly web app metadata for a clean experience on mobile and desktop.
- Fast, lightweight, and fully client-side.

## How It Works

1. You enter a URL.
2. Viewport Lab renders that URL inside frames sized to each selected device's CSS viewport.
3. All frames are arranged in the layout you choose, so you can compare them together.
4. For sites that disallow embedding, a pop-out window opens the page at the exact device size.
5. Your configuration is saved locally and can be shared or exported whenever you need.

Everything happens in your browser. There is no backend.

## Privacy

Viewport Lab is private by design.

- **No account** or sign-up required.
- Tested URLs, viewports and saved workspaces stay in your browser's **local storage**.
- The free tool **never sends project data to a server**.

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
npm install

# 3. Start the development server
npm run dev
```

Open the local address printed in your terminal (Vite usually uses `http://localhost:5173`).

### Build for production

```bash
npm run build      # outputs the production bundle to dist/
npm run preview    # serves the production build locally
```

> Script names follow the standard Vite setup. Check `package.json` if yours differ.

## Usage Guide

1. **Enter a URL** in the address field.
2. **Select devices** from the 85 presets, or add a custom width and height.
3. **Save a collection** if you want to reuse the same set of devices later.
4. **Pick a layout**: grid, strip, focus or compact.
5. **Pop out** a viewport if a site will not load inside the workspace.
6. **Save your workspace**, copy a **shareable link**, or **export JSON** to keep a backup.

### Tips

- Start with the **grid** layout for a broad overview, then switch to **focus** to debug one device.
- Test the widths just above and below your CSS breakpoints using **custom viewports**.
- Use **collections** to keep separate device sets for different projects.

## Deployment

The live site is hosted on **GitHub Pages** at <https://samanway-koley.github.io/viewportlab/>. Because the app is fully static, it can also be deployed to any static host (Netlify, Vercel, Cloudflare Pages, and so on) by serving the contents of `dist/` after running `npm run build`.

## Known Limitations

- **Embedding restrictions:** some websites block iframe embedding through `X-Frame-Options` or a `Content-Security-Policy` `frame-ancestors` rule. For these sites, use the **pop-out window** feature.
- **Emulation scope:** Viewport Lab tests **CSS viewport sizes**. It does not emulate a device's user agent, touch events, pixel ratio or browser-specific rendering quirks. Use real devices for final verification.
- **JavaScript required:** the workspace needs JavaScript enabled.

## Browser Support

Works in modern evergreen browsers: Chrome, Edge, Firefox and Safari.

## Contributing

Contributions, bug reports and feature requests are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

## Author

**Samanway Koley**

[![GitHub](https://img.shields.io/badge/GitHub-Samanway--Koley-181717?logo=github&logoColor=white)](https://github.com/Samanway-Koley)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/samanway-koley)
[![Email](https://img.shields.io/badge/Email-Contact-D14836?logo=gmail&logoColor=white)](mailto:samanway.koley@gmail.com)

---
