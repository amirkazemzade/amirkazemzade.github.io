/**
 * AppPresenter.js
 * Routes presentable content (Built-in @container Apps, Live URL Iframe, or
 * Uploaded Image/Video Media) onto all active screen slots of the current device,
 * including ChromeOS Window Manager wrapping on Google Book and split crease sync
 * on Z Fold / Z Flip.
 */

import { APP_DEFINITIONS, AppStateStore, renderBuiltinAppHtml } from './BuiltinApps.js?v=13';
import { LaptopWindowManager } from '../os/LaptopWindowManager.js?v=13';

export class AppPresenter {
  constructor({ onAppChange, onWindowStateChange, resolveScreenPoint } = {}) {
    this.store = new AppStateStore();
    this.onAppChange = onAppChange;
    this.onWindowStateChange = onWindowStateChange;
    this.resolveScreenPoint = resolveScreenPoint;

    this.sourceMode = 'builtin'; // 'builtin' | 'url' | 'media'
    this.activeAppId = 'signage-kmp';
    this.customUrl = 'https://example.org';
    this.mediaMain = null; // { url, type: 'image'|'video', name }
    this.mediaCover = null;
    this.mediaFit = 'cover';

    this.mountedDeviceId = null;
    this.mountedSlots = [];
    this.laptopWm = null;

    this.store.subscribe(() => this.refreshContent());
  }

  getAppDefinitions() {
    return APP_DEFINITIONS;
  }

  setApp(appId) {
    if (!APP_DEFINITIONS.some((a) => a.id === appId)) return;
    this.activeAppId = appId;
    this.sourceMode = 'builtin';
    this.store.update({ activeAppId: appId });
    this.refreshContent();
  }

  setSourceMode(mode) {
    this.sourceMode = mode;
    this.refreshContent();
  }

  setCustomUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return;
    this.customUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    this.sourceMode = 'url';
    this.refreshContent();
  }

  setMediaFile(file, targetSlot = 'main') {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) return;

    const objectUrl = URL.createObjectURL(file);
    const payload = {
      url: objectUrl,
      type: isVideo ? 'video' : 'image',
      name: file.name,
    };

    if (targetSlot === 'cover') {
      if (this.mediaCover?.url) URL.revokeObjectURL(this.mediaCover.url);
      this.mediaCover = payload;
    } else {
      if (this.mediaMain?.url) URL.revokeObjectURL(this.mediaMain.url);
      this.mediaMain = payload;
    }

    this.sourceMode = 'media';
    this.refreshContent();
  }

  setMediaFit(fit) {
    this.mediaFit = fit === 'contain' ? 'contain' : 'cover';
    this.refreshContent();
  }

  setLaptopWindowState(mode) {
    this.laptopWm?.setWindowState(mode);
  }

  getLaptopWindowState() {
    return this.laptopWm?.getWindowState() || 'windowed';
  }

  mountDeviceSlots(deviceId, slots) {
    this.mountedDeviceId = deviceId;
    this.mountedSlots = slots;
    this.laptopWm = null;

    slots.forEach((slot) => {
      slot.domEl.innerHTML = '';

      if (deviceId === 'google-book' && slot.id === 'laptop-main') {
        this.laptopWm = new LaptopWindowManager({
          apps: APP_DEFINITIONS,
          onAppSelect: (appId) => {
            this.activeAppId = appId;
            this.sourceMode = 'builtin';
            this.store.update({ activeAppId: appId });
            this.onAppChange?.(appId);
            this.refreshContent();
          },
          onWindowStateChange: (snap) => {
            this.onWindowStateChange?.(snap);
          },
          resolveScreenPoint: (clientX, clientY) =>
            this.resolveScreenPoint ? this.resolveScreenPoint(slot, clientX, clientY) : null,
        });
        slot.domEl.appendChild(this.laptopWm.rootEl);
      }

      this._attachScreenInteractionHandlers(slot.domEl);
    });

    this.refreshContent();
  }

  _attachScreenInteractionHandlers(containerEl) {
    if (containerEl.dataset.boundActions) return;
    containerEl.dataset.boundActions = '1';

    containerEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-app-action]');
      if (!btn) return;
      e.stopPropagation();
      this.store.dispatchAction(btn.dataset.appAction, btn.dataset.appPayload);
    });
  }

  _getPaneRoleForSlot(slotId) {
    if (slotId.endsWith('-cover')) return 'cover';
    if (slotId === 'watch-main') return 'watch';
    if (slotId === 'zfold-inner-left' || slotId === 'zflip-inner-top') return 'split-left';
    if (slotId === 'zfold-inner-right' || slotId === 'zflip-inner-bottom') return 'split-right';
    return 'full';
  }

  _buildCustomSourceMarkup(slotId, paneRole) {
    if (this.sourceMode === 'url') {
      if (paneRole === 'split-right') {
        return `
          <div class="app-viewport">
            <div class="app-flex-companion">
              <span class="app-pill app-pill--cyan">Fold Flex Companion</span>
              <h4>Live URL Presentation</h4>
              <p>Unfold flat (180°) for full-width unbroken iframe rendering across both halves.</p>
              <code class="app-url-code">${escapeHtml(this.customUrl)}</code>
            </div>
          </div>`;
      }
      return `
        <div class="app-iframe-wrap">
          <div class="app-iframe-bar">
            <span class="app-iframe-url">${escapeHtml(this.customUrl)}</span>
            <button type="button" class="app-mini-btn" data-reload-frame>Reload</button>
          </div>
          <iframe
            class="app-live-iframe"
            src="${escapeHtml(this.customUrl)}"
            title="Live app presentation frame"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            loading="lazy"
          ></iframe>
        </div>`;
    }

    if (this.sourceMode === 'media') {
      const media =
        paneRole === 'cover' && this.mediaCover
          ? this.mediaCover
          : this.mediaMain || this.mediaCover;

      if (!media) {
        return `
          <div class="app-media-empty">
            <strong>Drop Screenshot or Video</strong>
            <small>Use the App Source panel to upload PNG, JPG, WebP, MP4, or WebM media.</small>
          </div>`;
      }

      const splitClass =
        slotId === 'zfold-inner-left'
          ? 'app-media-split--left'
          : slotId === 'zfold-inner-right'
          ? 'app-media-split--right'
          : slotId === 'zflip-inner-top'
          ? 'app-media-split--top'
          : slotId === 'zflip-inner-bottom'
          ? 'app-media-split--bottom'
          : '';

      if (media.type === 'video') {
        return `
          <div class="app-media-stage ${splitClass}">
            <video src="${media.url}" class="app-media-el" style="object-fit:${this.mediaFit}" autoplay loop muted playsinline controls></video>
          </div>`;
      }
      return `
        <div class="app-media-stage ${splitClass}">
          <img src="${media.url}" alt="${escapeHtml(media.name)}" class="app-media-el" style="object-fit:${this.mediaFit}" />
        </div>`;
    }

    return renderBuiltinAppHtml(this.activeAppId, this.store.getState(), paneRole);
  }

  refreshContent() {
    const state = this.store.getState();
    const activeDef = APP_DEFINITIONS.find((a) => a.id === this.activeAppId) || APP_DEFINITIONS[0];

    const showMobileChrome = ['pixel-phone', 'android-tablet', 'z-fold-8', 'z-flip'].includes(
      this.mountedDeviceId
    );
    const flexAxis = this.mountedDeviceId === 'z-flip' ? 'vertical' : 'horizontal';
    const isFoldable = ['z-fold-8', 'z-flip'].includes(this.mountedDeviceId);

    this.mountedSlots.forEach((slot) => {
      const paneRole = this._getPaneRoleForSlot(slot.id);
      const html =
        this.sourceMode === 'builtin'
          ? renderBuiltinAppHtml(this.activeAppId, state, paneRole, {
              showMobileChrome,
              flexAxis,
              isFoldable,
            })
          : this._buildCustomSourceMarkup(slot.id, paneRole);

      if (this.mountedDeviceId === 'google-book' && slot.id === 'laptop-main' && this.laptopWm) {
        const windowTitle =
          this.sourceMode === 'url'
            ? this.customUrl
            : this.sourceMode === 'media'
            ? this.mediaMain?.name || 'Media Preview'
            : activeDef.name;
        this.laptopWm.setAppInfo(this.activeAppId, windowTitle);
        const mount = this.laptopWm.getContentMount();
        if (mount) {
          mount.innerHTML = html;
          this._bindReloadBtn(mount);
        }
      } else {
        const creaseClass =
          slot.id === 'zfold-inner-left'
            ? 'sim-crease-right'
            : slot.id === 'zfold-inner-right'
            ? 'sim-crease-left'
            : slot.id === 'zflip-inner-top'
            ? 'sim-crease-bottom'
            : slot.id === 'zflip-inner-bottom'
            ? 'sim-crease-top'
            : '';

        const seamClass =
          slot.id === 'zfold-inner-left'
            ? 'sim-seam-right'
            : slot.id === 'zfold-inner-right'
            ? 'sim-seam-left'
            : slot.id === 'zflip-inner-top'
            ? 'sim-seam-bottom'
            : slot.id === 'zflip-inner-bottom'
            ? 'sim-seam-top'
            : '';

        slot.domEl.classList.remove('sim-seam-right', 'sim-seam-left', 'sim-seam-bottom', 'sim-seam-top');
        if (seamClass) slot.domEl.classList.add(seamClass);

        slot.domEl.innerHTML = `<div class="sim-slot-inner ${creaseClass}">${html}</div>`;
        this._bindReloadBtn(slot.domEl);
      }
    });
  }

  _bindReloadBtn(container) {
    const reloadBtn = container.querySelector('[data-reload-frame]');
    const iframe = container.querySelector('.app-live-iframe');
    if (reloadBtn && iframe) {
      reloadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        iframe.src = iframe.src;
      });
    }
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
