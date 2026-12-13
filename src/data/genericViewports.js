export const GENERIC_VIEWPORT_WIDTHS = [
  { width: 320, defaultHeight: 568, label: '320px — Narrow Mobile' },
  { width: 360, defaultHeight: 800, label: '360px — Compact Android' },
  { width: 375, defaultHeight: 812, label: '375px — Compact iOS' },
  { width: 390, defaultHeight: 844, label: '390px — Modern Phone' },
  { width: 414, defaultHeight: 896, label: '414px — Plus Phone' },
  { width: 480, defaultHeight: 854, label: '480px — Landscape / Small Phablet' },
  { width: 768, defaultHeight: 1024, label: '768px — Tablet Portrait' },
  { width: 820, defaultHeight: 1180, label: '820px — Medium Tablet' },
  { width: 992, defaultHeight: 900, label: '992px — Classic lg Breakpoint' },
  { width: 1024, defaultHeight: 768, label: '1024px — Tablet Landscape / Small Laptop' },
  { width: 1280, defaultHeight: 800, label: '1280px — Laptop' },
  { width: 1366, defaultHeight: 768, label: '1366px — Widescreen Laptop' },
  { width: 1440, defaultHeight: 900, label: '1440px — Standard Desktop' },
  { width: 1536, defaultHeight: 960, label: '1536px — 2xl Breakpoint' },
  { width: 1920, defaultHeight: 1080, label: '1920px — Full HD 1080p' },
  { width: 2560, defaultHeight: 1440, label: '2560px — QHD 1440p' },
  { width: 3440, defaultHeight: 1440, label: '3440px — Ultrawide 21:9' }
];

export const DEFAULT_STARTER_COLLECTIONS = [
  {
    id: 'col-mobile-qa',
    name: 'Mobile QA',
    description: 'Narrow 320px baseline through large modern phones and a foldable.',
    isBuiltInStarter: true,
    items: [
      { presetId: 'bp-xs-320', name: 'XS Extra Small 320px', width: 320, height: 568, dpr: 1 },
      { presetId: 'galaxy-a10e-small-android', name: 'Galaxy A10e / Small Android', width: 360, height: 740, dpr: 2 },
      { presetId: 'iphone-12-13-14-15-16-16e', name: 'iPhone 12–16', width: 390, height: 844, dpr: 3 },
      { presetId: 'pixel-6-7-8-9', name: 'Google Pixel 6–9', width: 412, height: 915, dpr: 2.625 },
      { presetId: 'iphone-15-16-pro-max', name: 'iPhone 15/16 Pro Max', width: 440, height: 956, dpr: 3 }
    ]
  },
  {
    id: 'col-tablet-qa',
    name: 'Tablet QA',
    description: 'Foldable inner display, iPad mini, standard iPad, and 12.9-inch iPad Pro.',
    isBuiltInStarter: true,
    items: [
      { presetId: 'galaxy-z-fold-inner-unfolded', name: 'Galaxy Z Fold (Inner)', width: 904, height: 1092, dpr: 2.625 },
      { presetId: 'ipad-mini-6-a17-pro', name: 'iPad mini (6th Gen)', width: 744, height: 1133, dpr: 2 },
      { presetId: 'ipad-10th-air-11', name: 'iPad (10th) / Air 11"', width: 820, height: 1180, dpr: 2 },
      { presetId: 'ipad-air-13-pro-12-9-13', name: 'iPad Air 13" / Pro 12.9"', width: 1024, height: 1366, dpr: 2 }
    ]
  },
  {
    id: 'col-desktop-qa',
    name: 'Desktop QA',
    description: 'Compact laptop, 1440px design frame, 1080p Full HD, and Ultrawide.',
    isBuiltInStarter: true,
    items: [
      { presetId: 'standard-hd-compact-laptop', name: 'Compact Laptop 1280×800', width: 1280, height: 800, dpr: 1 },
      { presetId: 'bp-laptop-md-1440', name: 'Laptop MD 1440×900', width: 1440, height: 900, dpr: 1 },
      { presetId: 'desktop-fhd-1080p', name: 'Full HD 1920×1080', width: 1920, height: 1080, dpr: 1 },
      { presetId: 'ultrawide-21-9', name: 'Ultrawide 3440×1440', width: 3440, height: 1440, dpr: 1 }
    ]
  },
  {
    id: 'col-client-review',
    name: 'Client Review Trio',
    description: 'Balanced mobile, tablet, and laptop side-by-side comparison.',
    isBuiltInStarter: true,
    items: [
      { presetId: 'iphone-12-13-14-15-16-16e', name: 'iPhone 12–16', width: 390, height: 844, dpr: 3 },
      { presetId: 'ipad-10th-air-11', name: 'iPad (10th) / Air 11"', width: 820, height: 1180, dpr: 2 },
      { presetId: 'macbook-air-13-m1-m4', name: 'MacBook Air 13"', width: 1470, height: 956, dpr: 2 }
    ]
  }
];
