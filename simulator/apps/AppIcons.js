/**
 * AppIcons.js
 * Crisp vector SVG icons for all 7 device form factors, 4 portfolio apps,
 * studio controls, and generic enterprise hardware asset illustrations.
 */

export const DEVICE_ICONS = {
  'z-fold-8': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5l7-2v18l-7-2V5z"/><path d="M20 5l-7-2v18l7-2V5z"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`,
  'google-book': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19h20l-2-4H4l-2 4z"/></svg>`,
  'pixel-phone': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2" width="10" height="20" rx="2.5"/><line x1="11" y1="5" x2="13" y2="5"/></svg>`,
  'android-tablet': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.2"/><circle cx="12" cy="17.5" r="0.7" fill="currentColor"/></svg>`,
  'android-tv': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21l2-4m6 4l-2-4"/></svg>`,
  'z-flip': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="3" width="10" height="8" rx="1.8"/><rect x="7" y="13" width="10" height="8" rx="1.8"/><line x1="6" y1="12" x2="18" y2="12"/></svg>`,
  'wear-watch': `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6.5"/><path d="M9 5.8V3h6v2.8M9 18.2V21h6v-2.8"/><path d="M12 9v3l2 1.2"/></svg>`,
};

export const APP_ICONS = {
  'signage-kmp': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3ddc84" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2.5"/><path d="M9.5 8.5l5 2.5-5 2.5V8.5z" fill="#3ddc84"/><path d="M7 21h10"/></svg>`,
  'asset-management': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="13" width="7" height="7" rx="1.5"/><path d="M14 16.5h7m-3.5-3.5v7"/></svg>`,
  'edge-ai-vision': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4h3M4 4v3m16-3h-3m3 0v3M4 20h3m-3 0v-3m16 3h-3m3 0v-3"/></svg>`,
  'agri-logistics': `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h11v9H3z"/><path d="M14 9h4.5l2.5 3v3h-7V9z"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/></svg>`,
};

export const ASSET_ART = [
  // 0: Server Cluster Rack Node
  `<svg viewBox="0 0 110 110" class="app-artifact-svg" aria-hidden="true">
    <rect x="20" y="18" width="70" height="22" rx="5" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2.4"/>
    <rect x="20" y="46" width="70" height="22" rx="5" fill="rgba(61,220,132,0.12)" stroke="#3ddc84" stroke-width="2.4"/>
    <rect x="20" y="74" width="70" height="20" rx="5" fill="rgba(148,163,184,0.12)" stroke="#94a3b8" stroke-width="2.2"/>
    <circle cx="32" cy="29" r="3" fill="#38bdf8"/>
    <circle cx="32" cy="57" r="3" fill="#3ddc84"/>
    <circle cx="32" cy="84" r="3" fill="#94a3b8"/>
    <line x1="46" y1="29" x2="78" y2="29" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>
    <line x1="46" y1="57" x2="78" y2="57" stroke="#86efac" stroke-width="2" stroke-linecap="round"/>
  </svg>`,
  // 1: Field Calibration Module
  `<svg viewBox="0 0 110 110" class="app-artifact-svg" aria-hidden="true">
    <rect x="22" y="24" width="66" height="62" rx="10" fill="rgba(56,189,248,0.12)" stroke="#38bdf8" stroke-width="2.5"/>
    <circle cx="55" cy="52" r="18" fill="none" stroke="#7dd3fc" stroke-width="2.2"/>
    <path d="M55 52l10-10" stroke="#3ddc84" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="55" cy="52" r="3.5" fill="#3ddc84"/>
    <line x1="34" y1="77" x2="76" y2="77" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
  </svg>`,
  // 2: Edge Gateway Terminal
  `<svg viewBox="0 0 110 110" class="app-artifact-svg" aria-hidden="true">
    <rect x="26" y="34" width="58" height="44" rx="8" fill="rgba(167,139,250,0.14)" stroke="#a78bfa" stroke-width="2.5"/>
    <line x1="42" y1="34" x2="42" y2="18" stroke="#c4b5fd" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="68" y1="34" x2="68" y2="18" stroke="#c4b5fd" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="42" cy="16" r="3" fill="#3ddc84"/>
    <circle cx="68" cy="16" r="3" fill="#38bdf8"/>
    <path d="M38 56h34m-24-8v16m14-16v16" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/>
  </svg>`,
];
