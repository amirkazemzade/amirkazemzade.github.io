/**
 * SimulatorController.js
 * High-level orchestrator for the Cinematic Full-Bleed 3D Multi-Device Showcase.
 * Features a floating frosted glass HUD, collapsible slide-over Present & Studio drawer,
 * 1-click Keynote Choreography shots, Hide-HUD recording mode (H), PNG export,
 * and automatic CSS 3D fallback.
 */

import {
  DEVICES,
  FINISH_PRESETS,
  STAGE_SCENES,
  getDeviceSpec,
} from './DeviceCatalog.js?v=14';
import { HybridStage } from './HybridStage.js?v=14';
import { AppPresenter } from './apps/AppPresenter.js?v=14';
import { DEVICE_ICONS } from './apps/AppIcons.js?v=14';

export class DeviceSimulator {
  constructor({
    mountEl,
    initialDevice = 'z-fold-8',
    initialApp = 'asset-management',
    standalone = false,
  }) {
    if (!mountEl) throw new Error('DeviceSimulator requires a mountEl.');
    this.mountEl = mountEl;
    this.standalone = standalone;

    this.activeDeviceId = DEVICES.some((d) => d.id === initialDevice) ? initialDevice : 'z-fold-8';
    this.activeFinish = 'obsidian';
    this.activeScene = getDeviceSpec(this.activeDeviceId).defaultScene || 'keynote-dark';
    this.hasManualScene = false;
    this.isDrawerOpen = false;
    this.isHudHidden = false;
    this.isTurntable = false;
    this.isMotionPaused = false;
    this.isFallbackMode = false;

    this.deviceStates = Object.fromEntries(DEVICES.map((d) => [d.id, { ...d.defaults }]));

    this.stage = null;
    this.presenter = new AppPresenter({
      onAppChange: () => this._syncAppSelectorUi(),
      onWindowStateChange: (snap) => this._syncLaptopWindowHud(snap),
      resolveScreenPoint: (slot, cx, cy) => this.stage?.resolveScreenPoint(slot, cx, cy) || null,
    });
    this.presenter.activeAppId = initialApp;
    this.presenter.store.update({ activeAppId: initialApp });

    this._renderShell();
    this._initStage();
    this._bindGlobalControls();
    this._bindKeyboardShortcuts();

    this.selectDevice(this.activeDeviceId);
  }

  _renderShell() {
    const appDefs = this.presenter.getAppDefinitions();

    this.mountEl.innerHTML = `
      <div class="sim-studio sim-scene--${this.activeScene}" data-sim-studio>
        <!-- Full-Bleed Showcase Workspace -->
        <div class="sim-workspace">
          <div class="sim-viewport-wrap">
            <!-- Unified Top Glass Chrome Stack (Prevents Overlap at Any Width) -->
            <div class="sim-chrome-top">
              <div class="sim-topbar">
                <div class="sim-device-tabs" role="tablist" aria-label="Simulated devices">
                  ${DEVICES.map(
                    (d, i) => `
                    <button
                      type="button"
                      class="sim-device-tab ${d.id === this.activeDeviceId ? 'is-active' : ''}"
                      role="tab"
                      aria-selected="${d.id === this.activeDeviceId}"
                      data-sim-device="${d.id}"
                      title="${d.name} (Shortcut: ${i + 1})"
                    >
                      <span class="sim-device-tab__icon" aria-hidden="true">${DEVICE_ICONS[d.id] || ''}</span>
                      <span class="sim-device-tab__name">${d.shortName}</span>
                    </button>`
                  ).join('')}
                </div>

                <div class="sim-topbar-actions">
                  <button type="button" class="sim-pill-action sim-pill-action--choreo" data-sim-choreo title="Play Keynote reveal animation">
                    <span>▶</span>
                    <span data-sim-choreo-label>Unfold Reveal</span>
                  </button>
                  <button type="button" class="sim-pill-action" data-sim-drawer-toggle aria-expanded="false">
                    <span>⚙</span>
                    <span>Customize</span>
                  </button>
                  <button type="button" class="sim-icon-action" data-sim-snapshot title="Export PNG snapshot" aria-label="Export PNG snapshot">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  </button>
                  <button type="button" class="sim-icon-action" data-sim-hide-hud title="Hide HUD chrome (H)" aria-label="Hide HUD chrome" aria-pressed="false">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                  <button type="button" class="sim-icon-action" data-sim-cinema title="Toggle Cinema fullscreen" aria-label="Toggle Cinema fullscreen" aria-pressed="false">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                  </button>
                  ${
                    this.mountEl?.dataset?.singleFile === 'true'
                      ? ''
                      : this.standalone
                      ? `<a href="index.html" class="sim-pill-link">← Portfolio</a>`
                      : `<a href="simulator.html" class="sim-pill-link" target="_blank" rel="noopener noreferrer">Standalone ↗</a>`
                  }
                </div>
              </div>

              <!-- Secondary Floating Camera & Mode Pills -->
              <div class="sim-hud sim-hud--top">
                <div class="sim-seg-group" role="group" aria-label="Pointer mode">
                  <button type="button" class="sim-hud-btn is-active" data-sim-interact="smart" aria-pressed="true">
                    Interact App
                  </button>
                  <button type="button" class="sim-hud-btn" data-sim-interact="orbit" aria-pressed="false">
                    3D Orbit
                  </button>
                </div>

                <div class="sim-seg-group" role="group" aria-label="Camera angles">
                  <button type="button" class="sim-hud-btn" data-sim-cam="hero">3/4 Hero</button>
                  <button type="button" class="sim-hud-btn" data-sim-cam="front">Front</button>
                  <button type="button" class="sim-hud-btn" data-sim-cam="side">Hinge / Side</button>
                  <button type="button" class="sim-hud-btn" data-sim-cam="rear">Rear</button>
                </div>

                <div class="sim-seg-group">
                  <button type="button" class="sim-hud-btn" data-sim-turntable aria-pressed="false" title="Toggle turntable rotation">
                    ⟳ Spin
                  </button>
                  <span class="sim-tagline-pill" data-sim-tagline></span>
                </div>
              </div>
            </div>

            <!-- Restore HUD Button (shown only in Hide-HUD Mode) -->
            <button type="button" class="sim-restore-hud-btn" data-sim-hide-hud title="Restore Controls (H)">
              Show Controls (H)
            </button>

            <!-- 3D WebGL + CSS3D Canvas Host -->
            <div class="sim-viewport" data-sim-viewport tabindex="0" aria-label="Interactive 3D device viewport. Drag background to rotate, click inside screen to use app.">
              <div class="sim-orbit-hint" data-sim-orbit-hint aria-hidden="true">Drag stage to orbit · Scroll to zoom · Click screen to interact</div>
            </div>

            <!-- Contextual Hardware Control Dock (Bottom HUD) -->
            <div class="sim-hud sim-hud--bottom" data-sim-hw-controls></div>

            <!-- Collapsible Frosted Glass Slide-Over Inspector Drawer -->
            <aside class="sim-drawer" data-sim-drawer aria-label="App presentation and studio controls" aria-hidden="true">
              <div class="sim-drawer-head">
                <div>
                  <strong>Showcase Studio</strong>
                  <small>Present apps, URLs, media &amp; scenes</small>
                </div>
                <button type="button" class="sim-drawer-close" data-sim-drawer-toggle aria-label="Close drawer">✕</button>
              </div>

              <div class="sim-drawer-scroll">
                <div class="sim-panel">
                  <div class="sim-panel-head">
                    <h3>Present App</h3>
                    <div class="sim-source-tabs" role="tablist" aria-label="App content source">
                      <button type="button" class="sim-source-tab is-active" role="tab" aria-selected="true" data-sim-source="builtin">Apps</button>
                      <button type="button" class="sim-source-tab" role="tab" aria-selected="false" data-sim-source="url">Live URL</button>
                      <button type="button" class="sim-source-tab" role="tab" aria-selected="false" data-sim-source="media">Upload</button>
                    </div>
                  </div>

                  <!-- Builtin Apps Source -->
                  <div class="sim-source-pane" data-sim-pane="builtin">
                    <div class="sim-app-list">
                      ${appDefs
                        .map(
                          (app) => `
                        <button
                          type="button"
                          class="sim-app-card ${app.id === this.presenter.activeAppId ? 'is-active' : ''}"
                          data-sim-app="${app.id}"
                        >
                          <span class="sim-app-card__icon">${app.icon}</span>
                          <span class="sim-app-card__body">
                            <strong>${app.name}</strong>
                            <small>${app.badge}</small>
                          </span>
                        </button>`
                        )
                        .join('')}
                    </div>
                  </div>

                  <!-- Live URL Source -->
                  <div class="sim-source-pane" data-sim-pane="url" hidden>
                    <form class="sim-url-form" data-sim-url-form>
                      <label class="sim-field-label" for="sim-url-input">Web App or Dev Server URL</label>
                      <div class="sim-url-row">
                        <input
                          id="sim-url-input"
                          type="url"
                          class="sim-input"
                          placeholder="https://example.org or http://localhost:3000"
                          value="https://example.org"
                        />
                        <button type="submit" class="sim-action-pill">Load</button>
                      </div>
                    </form>
                    <p class="sim-help-note">
                      Note: External sites sending <code>X-Frame-Options: DENY</code> block iframe embedding; switch to <strong>3D Orbit</strong> mode to rotate freely over iframes.
                    </p>
                  </div>

                  <!-- Screenshot / Video Media Dropzone -->
                  <div class="sim-source-pane" data-sim-pane="media" hidden>
                    <label class="sim-dropzone" data-sim-dropzone>
                      <input type="file" accept="image/*,video/*" hidden data-sim-file-main />
                      <strong>Drop Screenshot or Video</strong>
                      <small>PNG, JPG, WebP, MP4, WebM · Main / Inner Screen</small>
                    </label>

                    <div class="sim-media-controls">
                      <label class="sim-cover-upload">
                        <input type="file" accept="image/*,video/*" hidden data-sim-file-cover />
                        <span>+ Optional Cover Screen Media (Fold / Flip)</span>
                      </label>
                      <div class="sim-seg-group">
                        <button type="button" class="sim-hud-btn is-active" data-sim-fit="cover">Cover Fit</button>
                        <button type="button" class="sim-hud-btn" data-sim-fit="contain">Contain Fit</button>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Hardware Finish & Studio Scenes -->
                <div class="sim-panel">
                  <h3>Hardware Finish</h3>
                  <div class="sim-swatch-row" role="group" aria-label="Chassis finish">
                    ${Object.values(FINISH_PRESETS)
                      .map(
                        (f) => `
                      <button
                        type="button"
                        class="sim-swatch-btn ${f.id === this.activeFinish ? 'is-active' : ''}"
                        data-sim-finish="${f.id}"
                        title="${f.label}"
                      >
                        <span class="sim-swatch-dot" style="background:${f.swatch}"></span>
                        <span>${f.label.split(' ')[0]}</span>
                      </button>`
                      )
                      .join('')}
                  </div>

                  <h3>Studio Environment</h3>
                  <div class="sim-scene-grid" role="group" aria-label="Studio environment">
                    ${Object.values(STAGE_SCENES)
                      .map(
                        (s) => `
                      <button
                        type="button"
                        class="sim-hud-btn sim-scene-btn ${s.id === this.activeScene ? 'is-active' : ''}"
                        data-sim-scene="${s.id}"
                      >
                        ${s.label}
                      </button>`
                      )
                      .join('')}
                  </div>
                </div>

                <!-- Shortcuts Reference -->
                <div class="sim-panel sim-panel--compact">
                  <div class="sim-shortcuts">
                    <span><kbd>1</kbd>–<kbd>7</kbd> Device</span>
                    <span><kbd>F</kbd> Fold / Lid</span>
                    <span><kbd>M</kbd> Max Window</span>
                    <span><kbd>H</kbd> Hide HUD</span>
                    <span><kbd>R</kbd> Reset Cam</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    `;

    this.studioEl = this.mountEl.querySelector('[data-sim-studio]');
    this.viewportEl = this.mountEl.querySelector('[data-sim-viewport]');
    this.taglineEl = this.mountEl.querySelector('[data-sim-tagline]');
    this.hwControlsEl = this.mountEl.querySelector('[data-sim-hw-controls]');
    this.drawerEl = this.mountEl.querySelector('[data-sim-drawer]');
    this.choreoLabelEl = this.mountEl.querySelector('[data-sim-choreo-label]');
    this.orbitHintEl = this.mountEl.querySelector('[data-sim-orbit-hint]');
  }

  _initStage() {
    this.stage = new HybridStage({
      viewportEl: this.viewportEl,
      onFallback: () => this._activateCssFallback(),
      onFirstInteract: () => this.orbitHintEl?.classList.add('is-dismissed'),
    });
  }

  _activateCssFallback() {
    this.isFallbackMode = true;
    this.studioEl.classList.add('is-css-fallback');
    this.fallbackHost = document.createElement('div');
    this.fallbackHost.className = 'sim-css-fallback-frame';
    this.viewportEl.appendChild(this.fallbackHost);
    this._renderFallbackDevice();
  }

  _renderFallbackDevice() {
    if (!this.isFallbackMode || !this.fallbackHost) return;
    const spec = getDeviceSpec(this.activeDeviceId);
    const slot = {
      id: `${this.activeDeviceId}-fallback`,
      domEl: document.createElement('div'),
      cssScale: spec.cssScale,
      cssWidthPx: 420,
      cssHeightPx: 620,
    };
    slot.domEl.className = 'sim-screen-surface sim-fallback-screen';
    this.fallbackHost.innerHTML = '';
    this.fallbackHost.appendChild(slot.domEl);
    this.presenter.mountDeviceSlots(this.activeDeviceId, [slot]);
  }

  _bindGlobalControls() {
    this.mountEl.addEventListener('click', (e) => {
      const deviceBtn = e.target.closest('[data-sim-device]');
      if (deviceBtn) {
        this.selectDevice(deviceBtn.dataset.simDevice);
        return;
      }

      if (e.target.closest('[data-sim-drawer-toggle]')) {
        this.toggleDrawer();
        return;
      }

      if (e.target.closest('[data-sim-choreo]')) {
        this.playActiveChoreography();
        return;
      }

      if (e.target.closest('[data-sim-snapshot]')) {
        this._downloadSnapshot();
        return;
      }

      if (e.target.closest('[data-sim-hide-hud]')) {
        this.toggleHideHud();
        return;
      }

      const camBtn = e.target.closest('[data-sim-cam]');
      if (camBtn) {
        this.stage?.setCameraPreset(camBtn.dataset.simCam);
        return;
      }

      const interactBtn = e.target.closest('[data-sim-interact]');
      if (interactBtn) {
        const mode = interactBtn.dataset.simInteract;
        this.stage?.setInteractionMode(mode);
        this.mountEl.querySelectorAll('[data-sim-interact]').forEach((b) => {
          const active = b === interactBtn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        return;
      }

      const sourceBtn = e.target.closest('[data-sim-source]');
      if (sourceBtn) {
        this._switchSourceTab(sourceBtn.dataset.simSource);
        return;
      }

      const appBtn = e.target.closest('[data-sim-app]');
      if (appBtn) {
        this.selectApp(appBtn.dataset.simApp, false);
        return;
      }

      const finishBtn = e.target.closest('[data-sim-finish]');
      if (finishBtn) {
        this.setFinish(finishBtn.dataset.simFinish);
        return;
      }

      const sceneBtn = e.target.closest('[data-sim-scene]');
      if (sceneBtn) {
        this.hasManualScene = true;
        this.setScene(sceneBtn.dataset.simScene);
        return;
      }

      const fitBtn = e.target.closest('[data-sim-fit]');
      if (fitBtn) {
        this.presenter.setMediaFit(fitBtn.dataset.simFit);
        this.mountEl.querySelectorAll('[data-sim-fit]').forEach((b) => {
          b.classList.toggle('is-active', b === fitBtn);
        });
        return;
      }

      if (e.target.closest('[data-sim-turntable]')) {
        this.isTurntable = !this.isTurntable;
        const btn = e.target.closest('[data-sim-turntable]');
        btn.classList.toggle('is-active', this.isTurntable);
        btn.setAttribute('aria-pressed', String(this.isTurntable));
        this.stage?.setTurntable(this.isTurntable);
        return;
      }

      if (e.target.closest('[data-sim-cinema]')) {
        this._toggleCinemaMode();
      }
    });

    // URL Form
    const urlForm = this.mountEl.querySelector('[data-sim-url-form]');
    const urlInput = this.mountEl.querySelector('#sim-url-input');
    urlForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (urlInput?.value) {
        this.presenter.setCustomUrl(urlInput.value);
      }
    });

    // Media Dropzone & Pickers
    const dropzone = this.mountEl.querySelector('[data-sim-dropzone]');
    const fileMain = this.mountEl.querySelector('[data-sim-file-main]');
    const fileCover = this.mountEl.querySelector('[data-sim-file-cover]');

    fileMain?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this.presenter.setMediaFile(file, 'main');
    });

    fileCover?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this.presenter.setMediaFile(file, 'cover');
    });

    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
      dropzone.addEventListener('dragleave', () => {
        dropzone.classList.remove('is-dragover');
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
        const file = e.dataTransfer?.files?.[0];
        if (file) this.presenter.setMediaFile(file, 'main');
      });
    }
  }

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isDrawerOpen) {
        this.toggleDrawer(false);
        return;
      }
      if (e.target.matches('input, textarea, select')) return;
      if (!this.mountEl.contains(document.activeElement) && !this.standalone) return;

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < DEVICES.length) {
        this.selectDevice(DEVICES[idx].id);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'r') {
        this.stage?.setCameraPreset('hero');
      } else if (key === 'f') {
        this._toggleFoldOrLid();
      } else if (key === 'h') {
        this.toggleHideHud();
      } else if (key === 'm' && this.activeDeviceId === 'google-book') {
        const cur = this.presenter.getLaptopWindowState();
        this.presenter.setLaptopWindowState(cur === 'maximized' ? 'windowed' : 'maximized');
      }
    });
  }

  toggleDrawer(forceState) {
    this.isDrawerOpen = typeof forceState === 'boolean' ? forceState : !this.isDrawerOpen;
    this.studioEl.classList.toggle('is-drawer-open', this.isDrawerOpen);
    this.drawerEl?.setAttribute('aria-hidden', String(!this.isDrawerOpen));
    this.mountEl.querySelectorAll('[data-sim-drawer-toggle]').forEach((btn) => {
      if (btn.hasAttribute('aria-expanded')) {
        btn.setAttribute('aria-expanded', String(this.isDrawerOpen));
      }
      btn.classList.toggle('is-active', this.isDrawerOpen);
    });
  }

  toggleHideHud(forceState) {
    this.isHudHidden = typeof forceState === 'boolean' ? forceState : !this.isHudHidden;
    this.studioEl.classList.toggle('is-hud-hidden', this.isHudHidden);
    const btn = this.mountEl.querySelector('[data-sim-hide-hud][aria-pressed]');
    btn?.setAttribute('aria-pressed', String(this.isHudHidden));
    btn?.classList.toggle('is-active', this.isHudHidden);
  }

  setFinish(finishId) {
    if (!FINISH_PRESETS[finishId]) return;
    this.activeFinish = finishId;
    this.stage?.setFinish(finishId);
    this.mountEl.querySelectorAll('[data-sim-finish]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.simFinish === finishId);
    });
  }

  setScene(sceneId) {
    const cfg = STAGE_SCENES[sceneId] || STAGE_SCENES['keynote-dark'];
    this.activeScene = cfg.id;
    Object.values(STAGE_SCENES).forEach((s) => {
      this.studioEl.classList.remove(s.cssClass);
    });
    this.studioEl.classList.add(cfg.cssClass);
    this.stage?.setScene(cfg.id);
    this.mountEl.querySelectorAll('[data-sim-scene]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.simScene === cfg.id);
    });
  }

  playActiveChoreography() {
    if (!this.stage || this.isMotionPaused) return;
    const spec = getDeviceSpec(this.activeDeviceId);
    const shot = spec.choreography?.[0];
    if (!shot) return;

    this.stage.playChoreography(shot.steps, {
      onStateSync: (statePatch) => {
        this.deviceStates[this.activeDeviceId] = {
          ...this.deviceStates[this.activeDeviceId],
          ...statePatch,
        };
        this._syncContextualControls();
      },
      onWindowState: (winState) => {
        if (this.activeDeviceId === 'google-book') {
          this.presenter.setLaptopWindowState(winState);
        }
      },
    });
  }

  _downloadSnapshot() {
    const dataUrl = this.stage?.captureSnapshotPng();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `device-showcase-${this.activeDeviceId}.png`;
    link.click();
  }

  _toggleFoldOrLid() {
    const state = this.deviceStates[this.activeDeviceId];
    if (this.activeDeviceId === 'z-fold-8' || this.activeDeviceId === 'z-flip') {
      const nextAngle = state.foldAngle > 90 ? 0 : 180;
      this.updateActiveDeviceState({ foldAngle: nextAngle });
    } else if (this.activeDeviceId === 'google-book') {
      const nextAngle = state.lidAngle > 45 ? 0 : 112;
      this.updateActiveDeviceState({ lidAngle: nextAngle });
    }
  }

  _toggleCinemaMode() {
    const isCurrentlyCinema = this.studioEl.classList.toggle('is-cinema');
    const btn = this.mountEl.querySelector('[data-sim-cinema]');
    btn?.classList.toggle('is-active', isCurrentlyCinema);
    btn?.setAttribute('aria-pressed', String(isCurrentlyCinema));

    if (isCurrentlyCinema && this.studioEl.requestFullscreen && !document.fullscreenElement) {
      this.studioEl.requestFullscreen().catch(() => {});
    } else if (!isCurrentlyCinema && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }

    setTimeout(() => this.stage?.resize(), 80);
  }

  _switchSourceTab(source) {
    this.mountEl.querySelectorAll('[data-sim-source]').forEach((b) => {
      const active = b.dataset.simSource === source;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    this.mountEl.querySelectorAll('[data-sim-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.simPane !== source;
    });
    this.presenter.setSourceMode(source);
  }

  _syncAppSelectorUi() {
    this.mountEl.querySelectorAll('[data-sim-app]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.simApp === this.presenter.activeAppId);
    });
  }

  selectApp(appId, switchToRecommendedDevice = false) {
    this.presenter.setApp(appId);
    this._switchSourceTab('builtin');
    this._syncAppSelectorUi();

    if (switchToRecommendedDevice) {
      const def = this.presenter.getAppDefinitions().find((a) => a.id === appId);
      if (def?.recommendedDevice) {
        this.selectDevice(def.recommendedDevice);
      }
    }
  }

  selectDevice(deviceId) {
    const spec = getDeviceSpec(deviceId);
    this.activeDeviceId = spec.id;

    this.mountEl.querySelectorAll('[data-sim-device]').forEach((tab) => {
      const active = tab.dataset.simDevice === spec.id;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (this.taglineEl) {
      this.taglineEl.textContent = spec.tagline;
    }

    if (this.choreoLabelEl) {
      this.choreoLabelEl.textContent = spec.choreography?.[0]?.label || 'Showcase Shot';
    }

    if (!this.hasManualScene && spec.defaultScene) {
      this.setScene(spec.defaultScene);
    }

    if (this.isFallbackMode) {
      this._renderFallbackDevice();
    } else {
      const deviceInstance = this.stage.loadDevice(spec.id, this.deviceStates[spec.id]);
      if (deviceInstance) {
        this.presenter.mountDeviceSlots(spec.id, deviceInstance.screenSlots);
      }
    }

    this._renderContextualControls();
  }

  updateActiveDeviceState(patch, instant = false) {
    this.deviceStates[this.activeDeviceId] = {
      ...this.deviceStates[this.activeDeviceId],
      ...patch,
    };
    this.stage?.updateDeviceState(patch, instant);
    this._syncContextualControls();
  }

  _renderContextualControls() {
    const id = this.activeDeviceId;
    const state = this.deviceStates[id];

    if (id === 'z-fold-8') {
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <label class="sim-hw-label" for="sim-fold-range">
            Fold Angle <strong data-sim-fold-val>${Math.round(state.foldAngle)}°</strong>
          </label>
          <input id="sim-fold-range" type="range" min="0" max="180" value="${state.foldAngle}" class="sim-slider" data-sim-range="foldAngle" />
          <div class="sim-seg-group">
            <button type="button" class="sim-hud-btn" data-sim-preset="foldAngle:0">Folded (0°)</button>
            <button type="button" class="sim-hud-btn" data-sim-preset="foldAngle:115">Flex (115°)</button>
            <button type="button" class="sim-hud-btn" data-sim-preset="foldAngle:180">Unfolded (180°)</button>
          </div>
        </div>
      `;
    } else if (id === 'z-flip') {
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <label class="sim-hw-label" for="sim-flip-range">
            Clamshell <strong data-sim-fold-val>${Math.round(state.foldAngle)}°</strong>
          </label>
          <input id="sim-flip-range" type="range" min="0" max="180" value="${state.foldAngle}" class="sim-slider" data-sim-range="foldAngle" />
          <div class="sim-seg-group">
            <button type="button" class="sim-hud-btn" data-sim-preset="foldAngle:0">Cover (0°)</button>
            <button type="button" class="sim-hud-btn" data-sim-preset="foldAngle:95">FlexCam (95°)</button>
            <button type="button" class="sim-hud-btn" data-sim-preset="foldAngle:180">Open (180°)</button>
          </div>
        </div>
      `;
    } else if (id === 'google-book') {
      const winMode = this.presenter.getLaptopWindowState();
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <label class="sim-hw-label" for="sim-lid-range">
            Lid Angle <strong data-sim-lid-val>${Math.round(state.lidAngle)}°</strong>
          </label>
          <input id="sim-lid-range" type="range" min="0" max="135" value="${state.lidAngle}" class="sim-slider" data-sim-range="lidAngle" />
          <div class="sim-seg-group">
            <button type="button" class="sim-hud-btn" data-sim-preset="lidAngle:0">Closed</button>
            <button type="button" class="sim-hud-btn" data-sim-preset="lidAngle:112">Laptop</button>
            <button type="button" class="sim-hud-btn" data-sim-preset="lidAngle:135">Open Wide</button>
          </div>
          <span class="sim-hw-divider" aria-hidden="true"></span>
          <div class="sim-seg-group" role="group" aria-label="ChromeOS window state">
            <button type="button" class="sim-hud-btn ${winMode === 'minimized' ? 'is-active' : ''}" data-sim-win="minimized">Minimize</button>
            <button type="button" class="sim-hud-btn ${winMode === 'windowed' ? 'is-active' : ''}" data-sim-win="windowed">Windowed</button>
            <button type="button" class="sim-hud-btn ${winMode === 'maximized' ? 'is-active' : ''}" data-sim-win="maximized">Maximize</button>
          </div>
        </div>
      `;
    } else if (id === 'pixel-phone' || id === 'android-tablet') {
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <span class="sim-hw-label">Orientation</span>
          <div class="sim-seg-group">
            <button type="button" class="sim-hud-btn ${state.orientation === 'portrait' ? 'is-active' : ''}" data-sim-preset="orientation:portrait">Portrait</button>
            <button type="button" class="sim-hud-btn ${state.orientation === 'landscape' ? 'is-active' : ''}" data-sim-preset="orientation:landscape">Landscape</button>
          </div>
        </div>
      `;
    } else if (id === 'android-tv') {
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <span class="sim-hw-label">Mounting</span>
          <div class="sim-seg-group">
            <button type="button" class="sim-hud-btn ${state.mountMode === 'stand' ? 'is-active' : ''}" data-sim-preset="mountMode:stand">Table Stand</button>
            <button type="button" class="sim-hud-btn ${state.mountMode === 'wall' ? 'is-active' : ''}" data-sim-preset="mountMode:wall">Wall Mount</button>
          </div>
        </div>
      `;
    } else if (id === 'wear-watch') {
      this.hwControlsEl.innerHTML = `
        <div class="sim-hw-group">
          <label class="sim-hw-label" for="sim-crown-range">
            Digital Crown <strong data-sim-crown-val>${Math.round(state.crownTurns || 0)}</strong>
          </label>
          <input id="sim-crown-range" type="range" min="-12" max="12" step="1" value="${state.crownTurns || 0}" class="sim-slider" data-sim-range="crownTurns" />
        </div>
      `;
    }

    this._bindHardwareEvents();
    this._syncContextualControls();
  }

  _bindHardwareEvents() {
    this.hwControlsEl.querySelectorAll('[data-sim-range]').forEach((slider) => {
      slider.addEventListener('input', (e) => {
        const key = e.target.dataset.simRange;
        this.updateActiveDeviceState({ [key]: Number(e.target.value) });
      });
    });

    this.hwControlsEl.querySelectorAll('[data-sim-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [key, rawVal] = btn.dataset.simPreset.split(':');
        const val = Number.isNaN(Number(rawVal)) ? rawVal : Number(rawVal);
        this.updateActiveDeviceState({ [key]: val });
      });
    });

    this.hwControlsEl.querySelectorAll('[data-sim-win]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if ((this.deviceStates['google-book']?.lidAngle ?? 112) < 25) {
          this.updateActiveDeviceState({ lidAngle: 112 });
        }
        this.presenter.setLaptopWindowState(btn.dataset.simWin);
      });
    });
  }

  _syncContextualControls() {
    const state = this.deviceStates[this.activeDeviceId];
    const foldVal = this.hwControlsEl.querySelector('[data-sim-fold-val]');
    if (foldVal && typeof state.foldAngle === 'number') {
      foldVal.textContent = `${Math.round(state.foldAngle)}°`;
      const slider = this.hwControlsEl.querySelector('[data-sim-range="foldAngle"]');
      if (slider) slider.value = String(state.foldAngle);
    }

    const lidVal = this.hwControlsEl.querySelector('[data-sim-lid-val]');
    if (lidVal && typeof state.lidAngle === 'number') {
      lidVal.textContent = `${Math.round(state.lidAngle)}°`;
      const slider = this.hwControlsEl.querySelector('[data-sim-range="lidAngle"]');
      if (slider) slider.value = String(state.lidAngle);
    }

    const crownVal = this.hwControlsEl.querySelector('[data-sim-crown-val]');
    if (crownVal && typeof state.crownTurns === 'number') {
      crownVal.textContent = `${Math.round(state.crownTurns)}`;
    }

    this.hwControlsEl.querySelectorAll('[data-sim-preset]').forEach((btn) => {
      const [key, rawVal] = btn.dataset.simPreset.split(':');
      const val = Number.isNaN(Number(rawVal)) ? rawVal : Number(rawVal);
      const matches =
        typeof val === 'number' ? Math.abs((state[key] ?? 0) - val) < 2 : state[key] === val;
      btn.classList.toggle('is-active', matches);
    });
  }

  _syncLaptopWindowHud(snap) {
    this.hwControlsEl.querySelectorAll('[data-sim-win]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.simWin === snap.mode);
    });
  }

  setMotionPaused(paused) {
    this.isMotionPaused = Boolean(paused);
    this.stage?.setMotionPaused(this.isMotionPaused);
    if (this.isMotionPaused && this.isTurntable) {
      this.isTurntable = false;
      this.stage?.setTurntable(false);
      const btn = this.mountEl.querySelector('[data-sim-turntable]');
      btn?.classList.remove('is-active');
      btn?.setAttribute('aria-pressed', 'false');
    }
  }

  dispose() {
    this.stage?.dispose();
  }
}
