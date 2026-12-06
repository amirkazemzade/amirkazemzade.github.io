/**
 * LaptopWindowManager.js
 * Pure state machine + interactive ChromeOS / Google Book desktop environment
 * supporting drag, multi-edge resize, top-edge snap, minimize-to-shelf,
 * maximize, and restore-to-windowed with preserved window geometry.
 */

export const DESKTOP_WIDTH = 1280;
export const DESKTOP_HEIGHT = 840;
export const SHELF_HEIGHT = 60;
export const WORKSPACE_HEIGHT = DESKTOP_HEIGHT - SHELF_HEIGHT;

export class WindowStateMachine {
  constructor(initialRect = { x: 165, y: 58, width: 950, height: 630 }) {
    this.desktopWidth = DESKTOP_WIDTH;
    this.workspaceHeight = WORKSPACE_HEIGHT;
    this.minWidth = 380;
    this.minHeight = 290;

    this.windowedRect = { ...initialRect };
    this.mode = 'windowed'; // 'windowed' | 'maximized' | 'minimized' | 'closed'
    this.prevOpenMode = 'windowed';
    this.snapPreview = false;
  }

  getActiveRect() {
    if (this.mode === 'maximized') {
      return { x: 0, y: 0, width: this.desktopWidth, height: this.workspaceHeight };
    }
    return { ...this.windowedRect };
  }

  setMode(nextMode) {
    if (nextMode === 'maximized') {
      this.maximize();
    } else if (nextMode === 'minimized') {
      this.minimize();
    } else if (nextMode === 'closed') {
      if (this.mode === 'windowed' || this.mode === 'maximized') {
        this.prevOpenMode = this.mode;
      }
      this.mode = 'closed';
    } else if (nextMode === 'windowed') {
      this.restoreToWindowed();
    }
    return this.getSnapshot();
  }

  maximize() {
    this.mode = 'maximized';
    this.prevOpenMode = 'maximized';
    this.snapPreview = false;
    return this.getSnapshot();
  }

  restoreToWindowed() {
    this.mode = 'windowed';
    this.prevOpenMode = 'windowed';
    this.snapPreview = false;
    return this.getSnapshot();
  }

  toggleMaximize() {
    if (this.mode === 'maximized') {
      return this.restoreToWindowed();
    }
    return this.maximize();
  }

  minimize() {
    if (this.mode === 'windowed' || this.mode === 'maximized') {
      this.prevOpenMode = this.mode;
    }
    this.mode = 'minimized';
    this.snapPreview = false;
    return this.getSnapshot();
  }

  restoreFromDock() {
    if (this.mode === 'minimized' || this.mode === 'closed') {
      this.mode = this.prevOpenMode === 'maximized' ? 'maximized' : 'windowed';
    } else if (this.mode === 'windowed' || this.mode === 'maximized') {
      // Clicking active shelf app minimizes it just like ChromeOS shelf
      return this.minimize();
    }
    return this.getSnapshot();
  }

  setPosition(nextX, nextY) {
    if (this.mode !== 'windowed') return this.getSnapshot();
    const maxX = this.desktopWidth - 120;
    const minX = -this.windowedRect.width + 120;
    const maxY = this.workspaceHeight - 44;
    this.windowedRect.x = Math.max(minX, Math.min(maxX, Math.round(nextX)));
    this.windowedRect.y = Math.max(0, Math.min(maxY, Math.round(nextY)));
    this.snapPreview = this.windowedRect.y <= 6;
    return this.getSnapshot();
  }

  resize(edge, dx, dy, startRect) {
    if (this.mode !== 'windowed') return this.getSnapshot();
    let { x, y, width, height } = { ...startRect };

    if (edge.includes('e')) {
      width = Math.max(this.minWidth, Math.min(this.desktopWidth - x, startRect.width + dx));
    }
    if (edge.includes('s')) {
      height = Math.max(this.minHeight, Math.min(this.workspaceHeight - y, startRect.height + dy));
    }
    if (edge.includes('w')) {
      const nextWidth = Math.max(
        this.minWidth,
        Math.min(startRect.x + startRect.width, startRect.width - dx)
      );
      x = startRect.x + (startRect.width - nextWidth);
      width = nextWidth;
    }
    if (edge.includes('n')) {
      const nextHeight = Math.max(
        this.minHeight,
        Math.min(startRect.y + startRect.height, startRect.height - dy)
      );
      y = Math.max(0, startRect.y + (startRect.height - nextHeight));
      height = nextHeight;
    }

    this.windowedRect = {
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height),
    };
    return this.getSnapshot();
  }

  getSnapshot() {
    return {
      mode: this.mode,
      prevOpenMode: this.prevOpenMode,
      rect: this.getActiveRect(),
      windowedRect: { ...this.windowedRect },
      snapPreview: this.snapPreview,
    };
  }
}

export class LaptopWindowManager {
  constructor({ apps = [], onAppSelect, onWindowStateChange, resolveScreenPoint }) {
    this.apps = apps;
    this.onAppSelect = onAppSelect;
    this.onWindowStateChange = onWindowStateChange;
    this.resolveScreenPoint = resolveScreenPoint;

    this.machine = new WindowStateMachine();
    this.activeAppId = apps[0]?.id || 'signage-kmp';
    this.activeTitle = apps[0]?.name || 'App Preview';

    this.rootEl = document.createElement('div');
    this.rootEl.className = 'cb-desktop';
    this._buildDom();
    this._bindEvents();
    this.render();
  }

  _buildDom() {
    this.rootEl.innerHTML = `
      <div class="cb-wallpaper" aria-hidden="true"></div>
      <div class="cb-desktop-shortcuts"></div>
      <div class="cb-snap-preview" hidden></div>
      <section class="cb-window" data-window-mode="windowed" aria-label="Application window">
        <header class="cb-window-bar">
          <div class="cb-window-identity">
            <span class="cb-window-badge" aria-hidden="true"></span>
            <span class="cb-window-title">Signage OS · KMP Desktop</span>
            <span class="cb-window-mode-chip">Windowed</span>
          </div>
          <div class="cb-window-controls">
            <button type="button" class="cb-win-btn cb-win-btn--min" data-win-action="minimize" title="Minimize to shelf" aria-label="Minimize window">
              <span>—</span>
            </button>
            <button type="button" class="cb-win-btn cb-win-btn--max" data-win-action="toggle-max" title="Maximize or restore window" aria-label="Maximize or restore window">
              <span class="cb-max-glyph">□</span>
            </button>
            <button type="button" class="cb-win-btn cb-win-btn--close" data-win-action="close" title="Close window" aria-label="Close window">
              <span>✕</span>
            </button>
          </div>
        </header>
        <div class="cb-window-body"></div>
        <div class="cb-resize-handle cb-resize-handle--e" data-resize="e"></div>
        <div class="cb-resize-handle cb-resize-handle--s" data-resize="s"></div>
        <div class="cb-resize-handle cb-resize-handle--w" data-resize="w"></div>
        <div class="cb-resize-handle cb-resize-handle--n" data-resize="n"></div>
        <div class="cb-resize-handle cb-resize-handle--se" data-resize="se"></div>
        <div class="cb-resize-handle cb-resize-handle--sw" data-resize="sw"></div>
        <div class="cb-resize-handle cb-resize-handle--ne" data-resize="ne"></div>
        <div class="cb-resize-handle cb-resize-handle--nw" data-resize="nw"></div>
      </section>
      <footer class="cb-shelf">
        <button type="button" class="cb-launcher-btn" data-win-action="launcher" title="Open / Restore Active App" aria-label="App Launcher">
          <span class="cb-launcher-dot"></span>
        </button>
        <div class="cb-shelf-apps"></div>
        <div class="cb-tray">
          <span class="cb-tray-pill">ChromeOS · KMP</span>
          <span class="cb-tray-clock">12:00</span>
        </div>
      </footer>
    `;

    this.shortcutsEl = this.rootEl.querySelector('.cb-desktop-shortcuts');
    this.snapPreviewEl = this.rootEl.querySelector('.cb-snap-preview');
    this.windowEl = this.rootEl.querySelector('.cb-window');
    this.titleBarEl = this.rootEl.querySelector('.cb-window-bar');
    this.titleTextEl = this.rootEl.querySelector('.cb-window-title');
    this.badgeEl = this.rootEl.querySelector('.cb-window-badge');
    this.modeChipEl = this.rootEl.querySelector('.cb-window-mode-chip');
    this.maxGlyphEl = this.rootEl.querySelector('.cb-max-glyph');
    this.bodyEl = this.rootEl.querySelector('.cb-window-body');
    this.shelfAppsEl = this.rootEl.querySelector('.cb-shelf-apps');
    this.clockEl = this.rootEl.querySelector('.cb-tray-clock');

    this._renderShelfAndShortcuts();
    this._updateClock();
  }

  _updateClock() {
    if (!this.clockEl) return;
    const now = new Date();
    this.clockEl.textContent = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  _renderShelfAndShortcuts() {
    const shortcutsHtml = this.apps
      .map(
        (app) => `
        <button type="button" class="cb-desktop-icon" data-launch-app="${app.id}">
          <span class="cb-icon-tile">${app.icon}</span>
          <span class="cb-icon-label">${app.shortName}</span>
        </button>`
      )
      .join('');
    this.shortcutsEl.innerHTML = shortcutsHtml;

    const shelfHtml = this.apps
      .map(
        (app) => `
        <button type="button" class="cb-shelf-app" data-shelf-app="${app.id}" title="${app.name}">
          <span class="cb-shelf-glyph">${app.icon}</span>
          <span class="cb-shelf-dot" aria-hidden="true"></span>
        </button>`
      )
      .join('');
    this.shelfAppsEl.innerHTML = shelfHtml;
  }

  _getPointerCoords(e) {
    if (typeof this.resolveScreenPoint === 'function') {
      const hit = this.resolveScreenPoint(e.clientX, e.clientY);
      if (hit) return hit;
    }
    const rect = this.rootEl.getBoundingClientRect();
    const scaleX = DESKTOP_WIDTH / Math.max(120, rect.width);
    const scaleY = DESKTOP_HEIGHT / Math.max(80, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  _bindEvents() {
    this.rootEl.addEventListener('click', (e) => {
      const actionBtn = e.target.closest('[data-win-action]');
      if (actionBtn) {
        const action = actionBtn.dataset.winAction;
        if (action === 'minimize') this.setWindowState('minimized');
        if (action === 'toggle-max') this.toggleMaximize();
        if (action === 'close') this.setWindowState('closed');
        if (action === 'launcher') this.machine.restoreFromDock();
        this.render();
        this._emitState();
        return;
      }

      const shelfBtn = e.target.closest('[data-shelf-app]');
      if (shelfBtn) {
        const appId = shelfBtn.dataset.shelfApp;
        if (appId === this.activeAppId) {
          this.machine.restoreFromDock();
        } else {
          this.activeAppId = appId;
          if (this.machine.mode === 'minimized' || this.machine.mode === 'closed') {
            this.machine.restoreFromDock();
          }
          this.onAppSelect?.(appId);
        }
        this.render();
        this._emitState();
        return;
      }

      const shortcutBtn = e.target.closest('[data-launch-app]');
      if (shortcutBtn) {
        const appId = shortcutBtn.dataset.launchApp;
        this.activeAppId = appId;
        if (this.machine.mode === 'minimized' || this.machine.mode === 'closed') {
          this.machine.setMode(this.machine.prevOpenMode);
        }
        this.onAppSelect?.(appId);
        this.render();
        this._emitState();
      }
    });

    this.titleBarEl.addEventListener('dblclick', (e) => {
      if (e.target.closest('[data-win-action]')) return;
      this.toggleMaximize();
      this.render();
      this._emitState();
    });

    // Pointer drag for moving window
    this.titleBarEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('[data-win-action]')) return;
      e.stopPropagation();

      if (this.machine.mode !== 'windowed') return;
      const startPt = this._getPointerCoords(e);
      const startRect = { ...this.machine.windowedRect };

      this.windowEl.classList.add('is-dragging');
      this.titleBarEl.setPointerCapture?.(e.pointerId);

      const onMove = (moveEvent) => {
        const pt = this._getPointerCoords(moveEvent);
        this.machine.setPosition(startRect.x + (pt.x - startPt.x), startRect.y + (pt.y - startPt.y));
        this.render();
      };

      const onUp = () => {
        this.windowEl.classList.remove('is-dragging');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        if (this.machine.snapPreview) {
          this.machine.maximize();
          this.render();
          this._emitState();
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp, { once: true });
    });

    // Pointer drag for edge/corner resizing
    this.rootEl.querySelectorAll('[data-resize]').forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || this.machine.mode !== 'windowed') return;
        e.stopPropagation();
        const edge = handle.dataset.resize;
        const startPt = this._getPointerCoords(e);
        const startRect = { ...this.machine.windowedRect };

        this.windowEl.classList.add('is-dragging');
        handle.setPointerCapture?.(e.pointerId);

        const onMove = (moveEvent) => {
          const pt = this._getPointerCoords(moveEvent);
          this.machine.resize(edge, pt.x - startPt.x, pt.y - startPt.y, startRect);
          this.render();
        };

        const onUp = () => {
          this.windowEl.classList.remove('is-dragging');
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp, { once: true });
      });
    });
  }

  _emitState() {
    this.onWindowStateChange?.(this.machine.getSnapshot());
  }

  setAppInfo(appId, title) {
    this.activeAppId = appId;
    this.activeTitle = title;
    this.render();
  }

  setWindowState(nextMode) {
    this.machine.setMode(nextMode);
    this.render();
    this._emitState();
  }

  toggleMaximize() {
    this.machine.toggleMaximize();
  }

  getWindowState() {
    return this.machine.mode;
  }

  getContentMount() {
    return this.bodyEl;
  }

  render() {
    const snap = this.machine.getSnapshot();
    const { mode, rect, snapPreview } = snap;

    this.windowEl.dataset.windowMode = mode;
    this.snapPreviewEl.hidden = !snapPreview;

    if (this.titleTextEl) {
      this.titleTextEl.textContent = this.activeTitle;
    }

    if (this.badgeEl) {
      const activeApp = this.apps.find((a) => a.id === this.activeAppId);
      this.badgeEl.innerHTML = activeApp?.icon || '◆';
    }

    if (this.modeChipEl) {
      this.modeChipEl.textContent =
        mode === 'maximized'
          ? 'Maximized'
          : mode === 'minimized'
          ? 'Minimized'
          : mode === 'closed'
          ? 'Closed'
          : `${rect.width}×${rect.height}`;
    }

    if (this.maxGlyphEl) {
      this.maxGlyphEl.textContent = mode === 'maximized' ? '❐' : '□';
    }

    if (mode === 'windowed') {
      this.windowEl.style.left = `${rect.x}px`;
      this.windowEl.style.top = `${rect.y}px`;
      this.windowEl.style.width = `${rect.width}px`;
      this.windowEl.style.height = `${rect.height}px`;
    } else if (mode === 'maximized') {
      this.windowEl.style.left = '0px';
      this.windowEl.style.top = '0px';
      this.windowEl.style.width = `${DESKTOP_WIDTH}px`;
      this.windowEl.style.height = `${WORKSPACE_HEIGHT}px`;
    }

    // Highlight active app in shelf
    this.shelfAppsEl.querySelectorAll('[data-shelf-app]').forEach((btn) => {
      const isCurrent = btn.dataset.shelfApp === this.activeAppId;
      btn.classList.toggle('is-active', isCurrent);
      btn.classList.toggle('is-minimized', isCurrent && mode === 'minimized');
      btn.classList.toggle('is-open', isCurrent && (mode === 'windowed' || mode === 'maximized'));
    });
  }
}
