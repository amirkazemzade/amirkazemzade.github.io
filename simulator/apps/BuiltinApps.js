/**
 * BuiltinApps.js
 * Reactive shared app state + container-query responsive full-canvas UIs
 * with crisp SVG vector artwork across all 7 devices.
 */

import { APP_ICONS, ASSET_ART } from './AppIcons.js?v=14';

export const APP_DEFINITIONS = [
  {
    id: 'signage-kmp',
    name: '24/7 Media Display OS',
    shortName: 'Media OS',
    icon: APP_ICONS['signage-kmp'],
    badge: 'KMP / CMP',
    accent: '#3ddc84',
    recommendedDevice: 'android-tv',
    subtitle: 'Offline-first A/B playback · R8 optimized · Android & Linux JVM',
  },
  {
    id: 'asset-management',
    name: 'Asset Management',
    shortName: 'Assets',
    icon: APP_ICONS['asset-management'],
    badge: 'Adaptive UI',
    accent: '#38bdf8',
    recommendedDevice: 'z-fold-8',
    subtitle: 'Multi-form-factor asset tracking, audits & offline Room catalog',
  },
  {
    id: 'edge-ai-vision',
    name: 'Edge AI Vision Node',
    shortName: 'Edge Vision',
    icon: APP_ICONS['edge-ai-vision'],
    badge: 'LiteRT + ONNX',
    accent: '#a78bfa',
    recommendedDevice: 'pixel-phone',
    subtitle: 'Real-time USB UVC/HAL camera stream inference on ARM edge hardware',
  },
  {
    id: 'agri-logistics',
    name: 'Logistics & RBAC Suite',
    shortName: 'Logistics',
    icon: APP_ICONS['agri-logistics'],
    badge: 'Multi-Role',
    accent: '#f59e0b',
    recommendedDevice: 'google-book',
    subtitle: 'Multi-role dispatch platform, RBAC permissions & operational dashboard',
  },
];

const MANAGED_ASSETS = [
  {
    code: 'AST-0419',
    title: 'Rack Server Cluster A4',
    location: 'Facility North · Bay 12',
    condition: 'Verified · Nominal',
    notes: 'Thermal telemetry nominal; automated offline audit log synced.',
    lastSync: '2m ago',
  },
  {
    code: 'AST-0872',
    title: 'Field Calibration Kit',
    location: 'Zone B · Maintenance Unit',
    condition: 'Inspection Due',
    notes: 'Scheduled calibration check verified and attached to Room queue.',
    lastSync: '14m ago',
  },
  {
    code: 'AST-1104',
    title: 'Edge Gateway Terminal',
    location: 'Sector 3 · Network Core',
    condition: 'Active · Synced',
    notes: 'Hardware inventory record and status attachments synchronized.',
    lastSync: '1h ago',
  },
];

const DISPATCH_ROLES = [
  { id: 'operator', label: 'Operator', activeBatches: '14 Units', status: 'Ready', nodeIndex: 0, detail: 'Staging batch queued for scheduled morning dispatch' },
  { id: 'courier', label: 'Courier', activeBatches: '6 Routes', status: 'In Transit', nodeIndex: 1, detail: 'Active corridor telemetry nominal · ETA 38m' },
  { id: 'hub', label: 'Dispatch Hub', activeBatches: '3 Docks', status: 'Receiving', nodeIndex: 2, detail: 'Inbound manifest verified via REST webhook' },
  { id: 'admin', label: 'RBAC Admin', activeBatches: '28 Users', status: 'Enforced', nodeIndex: 2, detail: 'Role-based access matrix & audit log synchronized' },
];

export class AppStateStore {
  constructor() {
    this.state = {
      activeAppId: 'signage-kmp',
      slotB: false,
      r8Shrunk: true,
      heapSamples: [41, 44, 39, 43, 46, 37, 42, 45, 40, 42],
      assetIndex: 0,
      assetReportsFiled: 12,
      assetChecks: [true, true, false],
      visionRunning: true,
      visionUseOnnx: false,
      visionConfidence: 96.4,
      visionFps: 29,
      agriRoleIndex: 0,
    };
    this.listeners = new Set();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getState() {
    return this.state;
  }

  update(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn(this.state));
  }

  dispatchAction(action, payload) {
    switch (action) {
      case 'toggle-slot':
        this.update({ slotB: !this.state.slotB });
        break;
      case 'toggle-r8':
        this.update({ r8Shrunk: !this.state.r8Shrunk });
        break;
      case 'pulse-heap':
        this.update({
          heapSamples: this.state.heapSamples.map(() => Math.round(32 + Math.random() * 24)),
        });
        break;
      case 'select-asset':
        this.update({ assetIndex: Number(payload) % MANAGED_ASSETS.length });
        break;
      case 'file-report':
        this.update({ assetReportsFiled: this.state.assetReportsFiled + 1 });
        break;
      case 'toggle-check': {
        const idx = Number(payload);
        const next = [...this.state.assetChecks];
        next[idx] = !next[idx];
        this.update({ assetChecks: next });
        break;
      }
      case 'toggle-vision':
        this.update({
          visionRunning: !this.state.visionRunning,
          visionFps: !this.state.visionRunning ? (this.state.visionUseOnnx ? 31 : 29) : 0,
        });
        break;
      case 'toggle-runtime': {
        const nextOnnx = !this.state.visionUseOnnx;
        this.update({
          visionUseOnnx: nextOnnx,
          visionFps: this.state.visionRunning ? (nextOnnx ? 31 : 29) : 0,
        });
        break;
      }
      case 'select-agri-role':
        this.update({ agriRoleIndex: Number(payload) % DISPATCH_ROLES.length });
        break;
      default:
        break;
    }
  }
}

function renderUnifiedSpanHtml(paneRole, isFoldable, flexAxis, pillClass, leftText, rightText) {
  if (!isFoldable) return '';
  if (paneRole === 'full') {
    return `
      <div class="app-unified-span">
        <div class="app-row-between">
          <span class="app-pill ${pillClass}">${leftText}</span>
          <span class="app-mono-muted">${rightText}</span>
        </div>
      </div>`;
  }
  if (flexAxis === 'horizontal' && paneRole === 'split-left') {
    return `
      <div class="app-unified-span app-unified-span--split app-unified-span--left">
        <div class="app-row-between">
          <span class="app-pill ${pillClass}">${leftText}</span>
          <span aria-hidden="true"></span>
        </div>
      </div>`;
  }
  if (flexAxis === 'horizontal' && paneRole === 'split-right') {
    return `
      <div class="app-unified-span app-unified-span--split app-unified-span--right">
        <div class="app-row-between">
          <span aria-hidden="true"></span>
          <span class="app-mono-muted">${rightText}</span>
        </div>
      </div>`;
  }
  return '';
}

function renderSignageMarkup(state, paneRole, options = {}) {
  const slotLabel = state.slotB ? 'Slot B (Staged)' : 'Slot A (Live)';
  const buildMode = state.r8Shrunk ? 'R8 Release' : 'Debug Build';
  const memMb = state.slotB ? 228 : 240;
  const { isFoldable = false, flexAxis = 'horizontal' } = options;
  const isFlexCam = flexAxis === 'vertical' && (paneRole === 'split-left' || paneRole === 'split-right');

  const broadcastVisualOnly = `
    <div class="app-broadcast-stage app-flexcam-stage">
      <div class="app-broadcast-canvas ${state.slotB ? 'is-slot-b' : ''}">
        <div class="app-row-between">
          <span class="app-pill app-pill--emerald">● LIVE PLAYBACK · ${slotLabel}</span>
          <span class="app-mono-muted">${isFlexCam ? 'FLEXCAM VIEW' : 'JNA / Native'}</span>
        </div>
        <div class="app-broadcast-hero">
          <span class="app-broadcast-eyebrow">4-LAYER KMP DISPLAY ENGINE</span>
          <h3>Zero-Leak 24/7 Loop</h3>
          <p>Atomic A/B media swap staged cleanly offline across embedded displays &amp; Linux JVM.</p>
          <div class="app-broadcast-progress"><span></span></div>
        </div>
        <div class="app-broadcast-ticker">
          <span>HEARTBEAT: 0 LEAKS</span>
          <span>WATCHDOG: OK</span>
          <span>MEM: ${memMb} MB</span>
        </div>
      </div>
    </div>
  `;

  const broadcastControlsOnly = `
    <div class="app-card app-card--fill app-flexcam-deck">
      <div class="app-row-between">
        <strong>FlexCam Control Deck</strong>
        <button type="button" class="app-mini-btn" data-app-action="pulse-heap">Sample</button>
      </div>
      <div class="app-btn-row">
        <button type="button" class="app-action-btn ${state.slotB ? 'is-on' : ''}" data-app-action="toggle-slot">
          <span>A/B Atomic Swap</span>
          <strong>${slotLabel}</strong>
        </button>
        <button type="button" class="app-action-btn ${state.r8Shrunk ? 'is-on' : ''}" data-app-action="toggle-r8">
          <span>R8 / ProGuard</span>
          <strong>${buildMode}</strong>
        </button>
      </div>
      <div class="app-kv-grid">
        <div><small>Native Pool</small><strong>JNA / JNI</strong></div>
        <div><small>Render Layer</small><strong>CMP + Web</strong></div>
        <div><small>Cache</small><strong>Room + SHA</strong></div>
      </div>
    </div>
  `;

  const broadcastStage = `
    <div class="app-broadcast-stage">
      <div class="app-broadcast-canvas ${state.slotB ? 'is-slot-b' : ''}">
        <div class="app-row-between">
          <span class="app-pill app-pill--emerald">● LIVE PLAYBACK · ${slotLabel}</span>
          <span class="app-mono-muted">JNA / Native</span>
        </div>
        <div class="app-broadcast-hero">
          <span class="app-broadcast-eyebrow">4-LAYER KMP DISPLAY ENGINE</span>
          <h3>Zero-Leak 24/7 Loop</h3>
          <p>Atomic A/B media swap staged cleanly offline across embedded displays &amp; Linux JVM.</p>
          <div class="app-broadcast-progress"><span></span></div>
        </div>
        <div class="app-broadcast-ticker">
          <span>HEARTBEAT: 0 LEAKS</span>
          <span>WATCHDOG: OK</span>
          <span>TELEMETRY: ACTIVE</span>
        </div>
      </div>

      <div class="app-btn-row">
        <button type="button" class="app-action-btn ${state.slotB ? 'is-on' : ''}" data-app-action="toggle-slot">
          <span>A/B Atomic Swap</span>
          <strong>${slotLabel}</strong>
        </button>
        <button type="button" class="app-action-btn ${state.r8Shrunk ? 'is-on' : ''}" data-app-action="toggle-r8">
          <span>R8 / ProGuard</span>
          <strong>${buildMode}</strong>
        </button>
      </div>
    </div>
  `;

  const telemetryRail = `
    <div class="app-card app-card--fill">
      <div class="app-row-between">
        <strong>Heap &amp; Runtime Monitor</strong>
        <button type="button" class="app-mini-btn" data-app-action="pulse-heap">Sample</button>
      </div>
      <div class="app-big-stat">${memMb} MB <small>/ Budget</small></div>
      <div class="app-bars">
        ${state.heapSamples.map((h) => `<span style="--bar-h:${h}%"></span>`).join('')}
      </div>
      <div class="app-kv-grid">
        <div><small>Native Pool</small><strong>JNA / JNI</strong></div>
        <div><small>Render Layer</small><strong>CMP + Web</strong></div>
        <div><small>Offline Cache</small><strong>Room + SHA</strong></div>
      </div>
    </div>
  `;

  if (paneRole === 'watch') {
    return `
      <div class="app-watch-ring">
        <span class="app-pill app-pill--emerald">24/7 OK</span>
        <strong class="app-watch-metric">${memMb} MB</strong>
        <small>${slotLabel}</small>
        <button type="button" class="app-mini-btn" data-app-action="toggle-slot">Swap Slot</button>
      </div>
    `;
  }
  if (isFlexCam && paneRole === 'split-left') return `<div class="app-stack">${broadcastVisualOnly}</div>`;
  if (isFlexCam && paneRole === 'split-right') return `<div class="app-stack">${broadcastControlsOnly}</div>`;
  const splitRibbon = renderUnifiedSpanHtml(
    paneRole,
    isFoldable,
    flexAxis,
    'app-pill--emerald',
    `UNIFIED STAGE · ${slotLabel.toUpperCase()}`,
    `Continuous Display Span · 0 Frame Drop · ${buildMode}`
  );
  if (paneRole === 'cover') return `<div class="app-stack">${broadcastStage}</div>`;
  if (paneRole === 'split-left') return `<div class="app-stack">${splitRibbon}${broadcastStage}</div>`;
  if (paneRole === 'split-right') return `<div class="app-stack">${splitRibbon}${telemetryRail}</div>`;
  return `<div class="app-responsive-grid">${splitRibbon}${broadcastStage}${telemetryRail}</div>`;
}

function renderAssetMarkup(state, paneRole, options = {}) {
  const active = MANAGED_ASSETS[state.assetIndex] || MANAGED_ASSETS[0];
  const artwork = ASSET_ART[state.assetIndex] || ASSET_ART[0];
  const checkLabels = ['Physical Check', 'Status Verified', 'Tag Linked'];
  const checksDone = state.assetChecks.filter(Boolean).length;
  const { isFoldable = false, flexAxis = 'horizontal' } = options;
  const isFlexCam = flexAxis === 'vertical' && (paneRole === 'split-left' || paneRole === 'split-right');

  const listPane = `
    <div class="app-card app-card--fill">
      <div class="app-row-between">
        <strong>Offline Asset Catalog</strong>
        <span class="app-pill app-pill--cyan">${state.assetReportsFiled} Synced</span>
      </div>
      <div class="app-list">
        ${MANAGED_ASSETS.map(
          (item, i) => `
          <button type="button" class="app-list-item ${i === state.assetIndex ? 'is-selected' : ''}" data-app-action="select-asset" data-app-payload="${i}">
            <div>
              <strong>${item.title}</strong>
              <small>${item.code} · ${item.location}</small>
            </div>
            <span class="app-badge">${item.lastSync}</span>
          </button>`
        ).join('')}
      </div>
    </div>
  `;

  const detailPane = `
    <div class="app-hero-card app-hero-card--cyan app-card--fill">
      <div class="app-row-between">
        <span class="app-pill app-pill--cyan">${active.code}</span>
        <span class="app-mono-muted">${active.condition}</span>
      </div>
      <div class="app-artifact-row">
        <div class="app-artifact-frame">${artwork}</div>
        <div>
          <h4 class="app-detail-title">${active.title}</h4>
          <p class="app-copy">${active.notes}</p>
        </div>
      </div>
      <div class="app-check-row">
        ${checkLabels
          .map(
            (lbl, idx) => `
          <button type="button" class="app-check-chip ${state.assetChecks[idx] ? 'is-checked' : ''}" data-app-action="toggle-check" data-app-payload="${idx}">
            <span>${state.assetChecks[idx] ? '✓' : '○'}</span>
            <span>${lbl}</span>
          </button>`
          )
          .join('')}
      </div>
      <button type="button" class="app-primary-btn" data-app-action="file-report">
        Submit Asset Inspection (+1)
      </button>
    </div>
  `;

  const flexCamTopInspector = `
    <div class="app-hero-card app-hero-card--cyan app-card--fill app-flexcam-stage">
      <div class="app-row-between">
        <span class="app-pill app-pill--cyan">${active.code} · FLEXCAM VIEW</span>
        <span class="app-mono-muted">${state.assetReportsFiled} Synced</span>
      </div>
      <div class="app-artifact-row">
        <div class="app-artifact-frame">${artwork}</div>
        <div>
          <h4 class="app-detail-title">${active.title}</h4>
          <p class="app-copy">${active.notes}</p>
        </div>
      </div>
    </div>
  `;

  const flexCamBottomDeck = `
    <div class="app-card app-card--fill app-flexcam-deck">
      <div class="app-row-between">
        <strong>Audit Controls</strong>
        <span class="app-mono-muted">${checksDone}/3 Checked</span>
      </div>
      <div class="app-check-row">
        ${MANAGED_ASSETS.map(
          (item, i) => `
          <button type="button" class="app-check-chip ${i === state.assetIndex ? 'is-checked' : ''}" data-app-action="select-asset" data-app-payload="${i}">
            <span>${item.code}</span>
          </button>`
        ).join('')}
      </div>
      <div class="app-check-row">
        ${checkLabels
          .map(
            (lbl, idx) => `
          <button type="button" class="app-check-chip ${state.assetChecks[idx] ? 'is-checked' : ''}" data-app-action="toggle-check" data-app-payload="${idx}">
            <span>${state.assetChecks[idx] ? '✓' : '○'}</span>
            <span>${lbl}</span>
          </button>`
          )
          .join('')}
      </div>
      <button type="button" class="app-primary-btn" data-app-action="file-report">
        Submit Asset Inspection (+1)
      </button>
    </div>
  `;

  if (paneRole === 'watch') {
    return `
      <div class="app-watch-ring">
        <span class="app-pill app-pill--cyan">${active.code}</span>
        <strong class="app-watch-metric">${state.assetReportsFiled}</strong>
        <small>${active.title.slice(0, 16)}</small>
        <button type="button" class="app-mini-btn" data-app-action="select-asset" data-app-payload="${state.assetIndex + 1}">Next Asset</button>
      </div>
    `;
  }
  if (isFlexCam && paneRole === 'split-left') return `<div class="app-stack">${flexCamTopInspector}</div>`;
  if (isFlexCam && paneRole === 'split-right') return `<div class="app-stack">${flexCamBottomDeck}</div>`;
  const splitRibbon = renderUnifiedSpanHtml(
    paneRole,
    isFoldable,
    flexAxis,
    'app-pill--cyan',
    `EXPANDED WORKSPACE · ${active.code}`,
    `Room Queue: ${checksDone}/3 Checks Verified · ${state.assetReportsFiled} Audits`
  );
  if (paneRole === 'cover') return `<div class="app-stack">${detailPane}</div>`;
  if (paneRole === 'split-left') return `<div class="app-stack">${splitRibbon}${listPane}</div>`;
  if (paneRole === 'split-right') return `<div class="app-stack">${splitRibbon}${detailPane}</div>`;
  return `<div class="app-responsive-grid">${splitRibbon}${listPane}${detailPane}</div>`;
}

function renderVisionMarkup(state, paneRole, options = {}) {
  const runtime = state.visionUseOnnx ? 'ONNX Runtime' : 'LiteRT Delegate';
  const latency = state.visionUseOnnx ? '18 ms' : '21 ms';
  const { isFoldable = false, flexAxis = 'horizontal' } = options;
  const isFlexCam = flexAxis === 'vertical' && (paneRole === 'split-left' || paneRole === 'split-right');

  const viewfinderOnly = `
    <div class="app-vision-feed ${state.visionRunning ? 'is-live' : ''} app-flexcam-stage">
      <div class="app-row-between">
        <span class="app-pill app-pill--violet">${state.visionRunning ? '● UVC Stream Live' : 'Paused'}</span>
        <span class="app-mono-muted">${state.visionFps} FPS · FLEXCAM</span>
      </div>
      <div class="app-vision-stage">
        <div class="app-vision-scanline" aria-hidden="true"></div>
        <div class="app-silhouette app-silhouette--person" aria-hidden="true"></div>
        <div class="app-bbox app-bbox--person">
          <span>Target #1 · ${state.visionConfidence}%</span>
        </div>
        <div class="app-bbox app-bbox--face">
          <span>ROI · Tracked</span>
        </div>
      </div>
    </div>
  `;

  const visionControlDeck = `
    <div class="app-card app-card--fill app-flexcam-deck">
      <div class="app-row-between">
        <strong>Inference Touch Deck</strong>
        <span class="app-mono-muted">${latency}</span>
      </div>
      <div class="app-btn-row">
        <button type="button" class="app-primary-btn" data-app-action="toggle-vision">
          ${state.visionRunning ? 'Pause Inference' : 'Resume Inference'}
        </button>
        <button type="button" class="app-action-btn ${state.visionUseOnnx ? 'is-on' : ''}" data-app-action="toggle-runtime">
          <span>Runtime</span>
          <strong>${runtime}</strong>
        </button>
      </div>
      <div class="app-kv-grid">
        <div><small>Inference</small><strong>${latency}</strong></div>
        <div><small>Backbone</small><strong>MobileNetV3</strong></div>
        <div><small>Buffer</small><strong>NV21 Zero-Copy</strong></div>
      </div>
    </div>
  `;

  const viewportPane = `
    <div class="app-vision-feed ${state.visionRunning ? 'is-live' : ''}">
      <div class="app-row-between">
        <span class="app-pill app-pill--violet">${state.visionRunning ? '● UVC Stream Live' : 'Paused'}</span>
        <span class="app-mono-muted">${state.visionFps} FPS · ARM64</span>
      </div>
      <div class="app-vision-stage">
        <div class="app-vision-scanline" aria-hidden="true"></div>
        <div class="app-silhouette app-silhouette--person" aria-hidden="true"></div>
        <div class="app-bbox app-bbox--person">
          <span>Target #1 · ${state.visionConfidence}%</span>
        </div>
        <div class="app-bbox app-bbox--face">
          <span>ROI · Tracked</span>
        </div>
      </div>
      <div class="app-btn-row">
        <button type="button" class="app-primary-btn" data-app-action="toggle-vision">
          ${state.visionRunning ? 'Pause Inference' : 'Resume Inference'}
        </button>
        <button type="button" class="app-action-btn ${state.visionUseOnnx ? 'is-on' : ''}" data-app-action="toggle-runtime">
          <span>Active Runtime</span>
          <strong>${runtime}</strong>
        </button>
      </div>
    </div>
  `;

  const telemetryPane = `
    <div class="app-card app-card--fill">
      <strong>Edge Vision HAL / UVC Pipeline</strong>
      <p class="app-copy">Conflated Flow frame buffer prevents backpressure spikes over external USB UVC/HAL camera feeds on edge ARM hardware.</p>
      <div class="app-kv-grid">
        <div><small>Inference</small><strong>${latency}</strong></div>
        <div><small>Backbone</small><strong>MobileNetV3</strong></div>
        <div><small>Buffer</small><strong>Zero-Copy NV21</strong></div>
      </div>
    </div>
  `;

  if (paneRole === 'watch') {
    return `
      <div class="app-watch-ring">
        <span class="app-pill app-pill--violet">Edge AI</span>
        <strong class="app-watch-metric">${state.visionFps} FPS</strong>
        <small>${runtime}</small>
        <button type="button" class="app-mini-btn" data-app-action="toggle-vision">${state.visionRunning ? 'Pause' : 'Run'}</button>
      </div>
    `;
  }
  if (isFlexCam && paneRole === 'split-left') return `<div class="app-stack">${viewfinderOnly}</div>`;
  if (isFlexCam && paneRole === 'split-right') return `<div class="app-stack">${visionControlDeck}</div>`;
  const splitRibbon = renderUnifiedSpanHtml(
    paneRole,
    isFoldable,
    flexAxis,
    'app-pill--violet',
    `UNIFIED HAL PIPELINE · ${runtime.toUpperCase()}`,
    `${state.visionFps} FPS · Latency ${latency} · Zero-Copy NV21`
  );
  if (paneRole === 'cover') return `<div class="app-stack">${viewportPane}</div>`;
  if (paneRole === 'split-left') return `<div class="app-stack">${splitRibbon}${viewportPane}</div>`;
  if (paneRole === 'split-right') return `<div class="app-stack">${splitRibbon}${telemetryPane}</div>`;
  return `<div class="app-responsive-grid">${splitRibbon}${viewportPane}${telemetryPane}</div>`;
}

function renderAgriMarkup(state, paneRole, options = {}) {
  const role = DISPATCH_ROLES[state.agriRoleIndex] || DISPATCH_ROLES[0];
  const { isFoldable = false, flexAxis = 'horizontal' } = options;
  const isFlexCam = flexAxis === 'vertical' && (paneRole === 'split-left' || paneRole === 'split-right');

  const roleTabs = `
    <div class="app-card app-card--fill ${isFlexCam ? 'app-flexcam-deck' : ''}">
      <div class="app-row-between">
        <strong>${isFlexCam ? 'FlexCam Role Pad' : 'Dispatch Role Matrix'}</strong>
        <span class="app-pill app-pill--amber">${role.status}</span>
      </div>
      <div class="app-role-grid">
        ${DISPATCH_ROLES.map(
          (r, idx) => `
          <button type="button" class="app-action-btn ${idx === state.agriRoleIndex ? 'is-on' : ''}" data-app-action="select-agri-role" data-app-payload="${idx}">
            <span>${r.label}</span>
            <strong>${r.activeBatches}</strong>
          </button>`
        ).join('')}
      </div>
    </div>
  `;

  const routeCard = `
    <div class="app-hero-card app-hero-card--amber app-card--fill ${isFlexCam ? 'app-flexcam-stage' : ''}">
      <div class="app-row-between">
        <span class="app-pill app-pill--amber">${role.label} Console</span>
        <span class="app-mono-muted">${isFlexCam ? 'FLEXCAM DISPLAY' : role.activeBatches}</span>
      </div>
      <svg viewBox="0 0 300 76" class="app-route-svg" aria-hidden="true">
        <path d="M 32 42 C 95 14, 195 66, 268 38" fill="none" stroke="rgba(245,158,11,0.28)" stroke-width="4" stroke-linecap="round"/>
        <path d="M 32 42 C 95 14, 195 66, 268 38" fill="none" stroke="#f59e0b" stroke-width="2.4" stroke-dasharray="7 6" class="app-route-dash"/>
        <circle cx="32" cy="42" r="${role.nodeIndex === 0 ? 9 : 6}" fill="${role.nodeIndex === 0 ? '#3ddc84' : '#fbbf24'}"/>
        <circle cx="150" cy="40" r="${role.nodeIndex === 1 ? 9 : 6}" fill="${role.nodeIndex === 1 ? '#3ddc84' : '#38bdf8'}"/>
        <circle cx="268" cy="38" r="${role.nodeIndex === 2 ? 9 : 6}" fill="${role.nodeIndex === 2 ? '#3ddc84' : '#a78bfa'}"/>
        <text x="32" y="65" text-anchor="middle" fill="#94a3b8" font-size="10">Origin</text>
        <text x="150" y="65" text-anchor="middle" fill="#94a3b8" font-size="10">Transit</text>
        <text x="268" y="65" text-anchor="middle" fill="#94a3b8" font-size="10">Hub</text>
      </svg>
      <p class="app-copy">${role.detail}</p>
      <div class="app-kv-grid">
        <div><small>Clients</small><strong>Android + Web</strong></div>
        <div><small>Delivery</small><strong>Automated CI/CD</strong></div>
      </div>
    </div>
  `;

  if (paneRole === 'watch') {
    return `
      <div class="app-watch-ring">
        <span class="app-pill app-pill--amber">${role.label}</span>
        <strong class="app-watch-metric">${role.activeBatches}</strong>
        <small>${role.status}</small>
        <button type="button" class="app-mini-btn" data-app-action="select-agri-role" data-app-payload="${state.agriRoleIndex + 1}">Switch Role</button>
      </div>
    `;
  }
  // Keep Top=Stage and Bottom=Role Matrix aligned cleanly across Z Flip FlexCam <-> Open transitions
  if (isFlexCam && paneRole === 'split-left') return `<div class="app-stack">${routeCard}</div>`;
  if (isFlexCam && paneRole === 'split-right') return `<div class="app-stack">${roleTabs}</div>`;
  const splitRibbon = renderUnifiedSpanHtml(
    paneRole,
    isFoldable,
    flexAxis,
    'app-pill--amber',
    `UNIFIED CORRIDOR · ${role.label.toUpperCase()}`,
    `${role.activeBatches} · Status: ${role.status}`
  );
  if (paneRole === 'cover') return `<div class="app-stack">${routeCard}</div>`;
  if (paneRole === 'split-left') return `<div class="app-stack">${splitRibbon}${roleTabs}</div>`;
  if (paneRole === 'split-right') return `<div class="app-stack">${splitRibbon}${routeCard}</div>`;
  if (flexAxis === 'vertical') return `<div class="app-responsive-grid">${splitRibbon}${routeCard}${roleTabs}</div>`;
  return `<div class="app-responsive-grid">${splitRibbon}${roleTabs}${routeCard}</div>`;
}

export function renderBuiltinAppHtml(appId, state, paneRole = 'full', options = {}) {
  const def = APP_DEFINITIONS.find((a) => a.id === appId) || APP_DEFINITIONS[0];
  let body = '';

  if (appId === 'signage-kmp') body = renderSignageMarkup(state, paneRole, options);
  else if (appId === 'asset-management') body = renderAssetMarkup(state, paneRole, options);
  else if (appId === 'edge-ai-vision') body = renderVisionMarkup(state, paneRole, options);
  else body = renderAgriMarkup(state, paneRole, options);

  if (paneRole === 'watch') {
    return `<div class="app-viewport app-viewport--watch">${body}</div>`;
  }

  const paneBadge =
    paneRole === 'split-left'
      ? 'Left Pane'
      : paneRole === 'split-right'
      ? 'Right Pane'
      : paneRole === 'cover'
      ? 'Cover View'
      : def.badge;

  const showMobileChrome = Boolean(options.showMobileChrome);
  const flexAxis = options.flexAxis || 'horizontal';
  const isSplitLeft = paneRole === 'split-left';
  const isSplitRight = paneRole === 'split-right';
  const isVerticalSplit = (isSplitLeft || isSplitRight) && flexAxis === 'vertical';
  const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  let statusBar = '';
  if (showMobileChrome) {
    if (isSplitLeft && flexAxis === 'horizontal') {
      statusBar = `<div class="app-android-statusbar" aria-hidden="true"><span>${nowStr}</span><span></span></div>`;
    } else if (isSplitRight && flexAxis === 'horizontal') {
      statusBar = `<div class="app-android-statusbar" aria-hidden="true"><span></span><span class="app-status-signals">5G · Wi-Fi · 98%</span></div>`;
    } else if (!(isSplitRight && flexAxis === 'vertical')) {
      statusBar = `<div class="app-android-statusbar" aria-hidden="true"><span>${nowStr}</span><span class="app-status-signals">5G · Wi-Fi · 98%</span></div>`;
    }
  }

  let headerBar = '';
  if (isSplitRight && flexAxis === 'horizontal') {
    headerBar = `
      <header class="app-chrome-bar app-chrome-bar--companion">
        <span aria-hidden="true"></span>
        <span class="app-chrome-badge">
          <span class="badge-flex">Flex Book</span>
          <span class="badge-open">${def.badge}</span>
        </span>
      </header>
    `;
  } else if (!(isSplitRight && flexAxis === 'vertical')) {
    headerBar = `
      <header class="app-chrome-bar ${isSplitLeft && flexAxis === 'horizontal' ? 'app-chrome-bar--primary-split' : ''}">
        <div class="app-chrome-brand">
          <span class="app-chrome-icon">${def.icon}</span>
          <div>
            <strong>${def.name}</strong>
            <small>${def.subtitle}</small>
          </div>
        </div>
        ${isSplitLeft ? '' : `<span class="app-chrome-badge">${paneBadge}</span>`}
      </header>
    `;
  }

  const showBottomGesture =
    showMobileChrome && !(isSplitLeft && flexAxis === 'vertical');

  const gestureBar = showBottomGesture
    ? `<div class="app-android-gesture ${isSplitLeft && flexAxis === 'horizontal' ? 'is-half-left' : isSplitRight && flexAxis === 'horizontal' ? 'is-half-right' : ''}" aria-hidden="true"><span></span></div>`
    : '';

  return `
    <div class="app-viewport ${showMobileChrome ? 'has-mobile-chrome' : ''} ${options.isFoldable ? 'is-foldable' : ''}" data-pane-role="${paneRole}" data-flex-axis="${isVerticalSplit ? 'vertical' : flexAxis}">
      ${statusBar}
      ${headerBar}
      <div class="app-content-scroll">
        ${body}
      </div>
      ${gestureBar}
    </div>
  `;
}
