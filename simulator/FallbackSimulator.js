/**
 * FallbackSimulator.js
 * Pure zero-dependency interactive CSS 3D Multi-Device Fallback used automatically
 * if Three.js CDN cannot be reached offline or WebGL fails to initialize.
 */

import { DEVICES, STAGE_SCENES, getDeviceSpec } from './DeviceCatalog.js?v=14';
import { AppPresenter } from './apps/AppPresenter.js?v=14';
import { DEVICE_ICONS } from './apps/AppIcons.js?v=14';

export class FallbackSimulator {
  constructor({ mountEl, initialDevice = 'z-fold-8', initialApp = 'asset-management', standalone = false }) {
    this.mountEl = mountEl;
    this.standalone = standalone;
    this.activeDeviceId = DEVICES.some((d) => d.id === initialDevice) ? initialDevice : 'z-fold-8';
    this.activeScene = getDeviceSpec(this.activeDeviceId).defaultScene || 'keynote-dark';
    this.isDrawerOpen = false;
    this.deviceStates = Object.fromEntries(DEVICES.map((d) => [d.id, { ...d.defaults }]));

    this.presenter = new AppPresenter({
      onAppChange: () => this._syncAppUi(),
      onWindowStateChange: () => this._renderHwControls(),
    });
    this.presenter.activeAppId = initialApp;
    this.presenter.store.update({ activeAppId: initialApp });

    this._renderShell();
    this._bindEvents();
    this.selectDevice(this.activeDeviceId);
  }

  _renderShell() {
    const apps = this.presenter.getAppDefinitions();
    this.mountEl.innerHTML = `
      <div class="sim-studio sim-scene--${this.activeScene} is-css-fallback" data-sim-studio>
        <div class="sim-workspace">
          <div class="sim-viewport-wrap">
            <div class="sim-chrome-top">
              <div class="sim-topbar">
                <div class="sim-device-tabs" role="tablist">
                  ${DEVICES.map(
                    (d) => `
                    <button type="button" class="sim-device-tab ${d.id === this.activeDeviceId ? 'is-active' : ''}" data-sim-device="${d.id}">
                      <span class="sim-device-tab__icon" aria-hidden="true">${DEVICE_ICONS[d.id] || ''}</span>
                      <span class="sim-device-tab__name">${d.shortName}</span>
                    </button>`
                  ).join('')}
                </div>
                <div class="sim-topbar-actions">
                  <span class="sim-tagline-pill">CSS 3D Mode</span>
                  <button type="button" class="sim-pill-action" data-sim-drawer-toggle aria-expanded="false">
                    <span>⚙</span><span>Customize</span>
                  </button>
                </div>
              </div>
            </div>
            <div class="sim-viewport" data-sim-viewport>
              <div class="sim-css-fallback-frame" data-fallback-frame></div>
            </div>
            <div class="sim-hud sim-hud--bottom" data-sim-hw-controls></div>
            <aside class="sim-drawer" data-sim-drawer aria-hidden="true">
              <div class="sim-drawer-head">
                <div><strong>Showcase Studio</strong><small>Offline CSS 3D Fallback</small></div>
                <button type="button" class="sim-drawer-close" data-sim-drawer-toggle>✕</button>
              </div>
              <div class="sim-drawer-scroll">
                <div class="sim-panel">
                  <h3>Present App</h3>
                  <div class="sim-app-list">
                    ${apps
                      .map(
                        (a) => `
                      <button type="button" class="sim-app-card ${a.id === this.presenter.activeAppId ? 'is-active' : ''}" data-sim-app="${a.id}">
                        <span class="sim-app-card__icon">${a.icon}</span>
                        <span class="sim-app-card__body">
                          <strong>${a.name}</strong>
                          <small>${a.badge}</small>
                        </span>
                      </button>`
                      )
                      .join('')}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    `;
    this.studioEl = this.mountEl.querySelector('[data-sim-studio]');
    this.frameHost = this.mountEl.querySelector('[data-fallback-frame]');
    this.hwControlsEl = this.mountEl.querySelector('[data-sim-hw-controls]');
    this.drawerEl = this.mountEl.querySelector('[data-sim-drawer]');
  }

  _bindEvents() {
    this.mountEl.addEventListener('click', (e) => {
      const devBtn = e.target.closest('[data-sim-device]');
      if (devBtn) return this.selectDevice(devBtn.dataset.simDevice);
      const appBtn = e.target.closest('[data-sim-app]');
      if (appBtn) return this.selectApp(appBtn.dataset.simApp);
      if (e.target.closest('[data-sim-drawer-toggle]')) {
        this.isDrawerOpen = !this.isDrawerOpen;
        this.studioEl.classList.toggle('is-drawer-open', this.isDrawerOpen);
        this.drawerEl?.setAttribute('aria-hidden', String(!this.isDrawerOpen));
      }
    });
  }

  setScene(sceneId) {
    const cfg = STAGE_SCENES[sceneId] || STAGE_SCENES['keynote-dark'];
    Object.values(STAGE_SCENES).forEach((s) => this.studioEl.classList.remove(s.cssClass));
    this.studioEl.classList.add(cfg.cssClass);
  }

  selectApp(appId, switchToRecommended = false) {
    this.presenter.setApp(appId);
    this._syncAppUi();
    if (switchToRecommended) {
      const def = this.presenter.getAppDefinitions().find((a) => a.id === appId);
      if (def?.recommendedDevice) this.selectDevice(def.recommendedDevice);
    }
  }

  _syncAppUi() {
    this.mountEl.querySelectorAll('[data-sim-app]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.simApp === this.presenter.activeAppId);
    });
  }

  selectDevice(deviceId) {
    const spec = getDeviceSpec(deviceId);
    this.activeDeviceId = spec.id;
    this.mountEl.querySelectorAll('[data-sim-device]').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.simDevice === spec.id);
    });

    const screenEl = document.createElement('div');
    screenEl.className = 'sim-screen-surface sim-fallback-screen';
    if (spec.id === 'wear-watch') {
      screenEl.classList.add('sim-screen-surface--circle');
      screenEl.style.width = 'min(320px, calc(100vw - 4.5rem))';
      screenEl.style.height = 'min(320px, calc(100vw - 4.5rem))';
    } else if (spec.id === 'google-book' || spec.id === 'android-tv') {
      screenEl.style.width = 'min(820px, calc(100vw - 3rem))';
      screenEl.style.height = 'min(520px, 56dvh)';
    } else if (spec.id === 'z-fold-8' || spec.id === 'android-tablet') {
      screenEl.style.width = 'min(640px, calc(100vw - 3rem))';
      screenEl.style.height = 'min(500px, 56dvh)';
    }

    this.frameHost.innerHTML = '';
    this.frameHost.appendChild(screenEl);

    this.presenter.mountDeviceSlots(spec.id, [
      {
        id: spec.id === 'google-book' ? 'laptop-main' : `${spec.id}-main`,
        domEl: screenEl,
        cssScale: spec.cssScale,
        cssWidthPx: 820,
        cssHeightPx: 520,
      },
    ]);

    this._renderHwControls();
  }

  _renderHwControls() {
    if (this.activeDeviceId === 'google-book') {
      const mode = this.presenter.getLaptopWindowState();
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <div class="sim-seg-group">
            <button type="button" class="sim-hud-btn ${mode === 'minimized' ? 'is-active' : ''}" data-fb-win="minimized">Minimize</button>
            <button type="button" class="sim-hud-btn ${mode === 'windowed' ? 'is-active' : ''}" data-fb-win="windowed">Windowed</button>
            <button type="button" class="sim-hud-btn ${mode === 'maximized' ? 'is-active' : ''}" data-fb-win="maximized">Maximize</button>
          </div>
        </div>`;
      this.hwControlsEl.querySelectorAll('[data-fb-win]').forEach((b) => {
        b.addEventListener('click', () => this.presenter.setLaptopWindowState(b.dataset.fbWin));
      });
    } else {
      this.hwControlsEl.innerHTML = '';
    }
  }

  setMotionPaused() {}
}
