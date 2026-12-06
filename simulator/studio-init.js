/**
 * studio-init.js
 * Dynamically imports the Three.js Hybrid DeviceSimulator and falls back cleanly
 * to the zero-dependency CSS 3D FallbackSimulator if Three.js CDN is unreachable.
 */

const APP_TO_DEVICE = {
  'signage-kmp': 'android-tv',
  'asset-management': 'z-fold-8',
  'edge-ai-vision': 'pixel-phone',
  'agri-logistics': 'google-book',
};

async function bootSimulator() {
  const root = document.getElementById('device-simulator-root');
  if (!root) return;

  const isStandalone = root.dataset.standalone === 'true';
  const params = new URLSearchParams(window.location.search);
  const initialDevice = params.get('device') || root.dataset.initialDevice || 'z-fold-8';
  const initialApp = params.get('app') || root.dataset.initialApp || 'asset-management';
  const initialFinish = params.get('finish');
  const initialBackdrop = params.get('scene') || params.get('backdrop');

  let simulator;
  try {
    const { DeviceSimulator } = await import('./SimulatorController.js?v=13');
    simulator = new DeviceSimulator({
      mountEl: root,
      initialDevice,
      initialApp,
      standalone: isStandalone,
    });
  } catch (err) {
    console.warn('Three.js simulator module failed to load; using CSS 3D fallback.', err);
    const { FallbackSimulator } = await import('./FallbackSimulator.js?v=13');
    simulator = new FallbackSimulator({
      mountEl: root,
      initialDevice,
      initialApp,
      standalone: isStandalone,
    });
  }

  if (initialFinish) {
    simulator.setFinish?.(initialFinish);
  }
  if (initialBackdrop) {
    if (simulator.hasManualScene !== undefined) simulator.hasManualScene = true;
    simulator.setScene?.(initialBackdrop);
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || document.body.classList.contains('motion-paused')) {
    simulator.setMotionPaused(true);
  }

  window.addEventListener('motion:change', (e) => {
    simulator.setMotionPaused(Boolean(e.detail?.paused));
  });

  window.addEventListener('simulator:preview', (e) => {
    const { appId, deviceId } = e.detail || {};
    const targetDevice = deviceId || APP_TO_DEVICE[appId] || 'z-fold-8';
    if (appId) {
      simulator.selectApp(appId, false);
    }
    simulator.selectDevice(targetDevice);
  });

  window.__DEVICE_SIMULATOR__ = simulator;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootSimulator, { once: true });
} else {
  bootSimulator();
}
