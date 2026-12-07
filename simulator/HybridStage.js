/**
 * HybridStage.js
 * Synchronized Three.js WebGLRenderer + CSS3DRenderer 3D stage with:
 * - Custom Softbox PMREM reflections & grounded StudioEnvironment (4 scenes + contact shadows)
 * - OrbitControls + smart pointer routing (interact inside apps vs orbit on frame/backdrop)
 * - Per-frame world-normal backface & fold occlusion culling
 * - Exact 3D plane-raycast screen coordinate resolver for Laptop window drag/resize
 * - Multi-step Keynote Choreography sequencer + PNG stage snapshot capture
 * - IntersectionObserver auto-sleep when scrolled offscreen
 */

import * as THREE from 'three';
import { CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { STAGE_SCENES, computeResponsiveFov, getDeviceSpec } from './DeviceCatalog.js?v=14';
import { StudioEnvironment, buildSoftboxEnvironment } from './StudioEnvironment.js?v=14';
import { applyFinishToMaterials, createFinishMaterials } from './builders/GeometryUtils.js?v=14';
import { buildZFoldDevice } from './builders/ZFoldBuilder.js?v=14';
import { buildLaptopDevice } from './builders/LaptopBuilder.js?v=14';
import { buildPhoneDevice } from './builders/PhoneBuilder.js?v=14';
import { buildTabletDevice } from './builders/TabletBuilder.js?v=14';
import { buildTvKioskDevice } from './builders/TvKioskBuilder.js?v=14';
import { buildZFlipDevice } from './builders/ZFlipBuilder.js?v=14';
import { buildWatchDevice } from './builders/WatchBuilder.js?v=14';

const BUILDERS = {
  'z-fold-8': buildZFoldDevice,
  'google-book': buildLaptopDevice,
  'pixel-phone': buildPhoneDevice,
  'android-tablet': buildTabletDevice,
  'android-tv': buildTvKioskDevice,
  'z-flip': buildZFlipDevice,
  'wear-watch': buildWatchDevice,
};

export class HybridStage {
  constructor({ viewportEl, onFallback, onFirstInteract }) {
    this.viewportEl = viewportEl;
    this.onFallback = onFallback;
    this.onFirstInteract = onFirstInteract;

    this.disposed = false;
    this.isVisible = true;
    this.isMotionPaused = false;
    this.turntableEnabled = false;
    this.interactionMode = 'smart'; // 'smart' | 'orbit'
    this.sceneId = 'keynote-dark';

    this.activeDeviceId = null;
    this.activeDevice = null;
    this.targetDeviceState = {};
    this.currentDeviceState = {};
    this._foldVelocity = 0;

    this.cameraGoalPos = new THREE.Vector3(1.0, 0.28, 6.2);
    this.cameraGoalTarget = new THREE.Vector3(0, -0.04, 0);
    this.isCameraAnimating = false;
    this._choreoTimers = [];

    this._worldQuat = new THREE.Quaternion();
    this._worldNormal = new THREE.Vector3();
    this._worldPos = new THREE.Vector3();
    this._toCam = new THREE.Vector3();
    this._raycaster = new THREE.Raycaster();
    this._ndc = new THREE.Vector2();
    this._plane = new THREE.Plane();
    this._hitWorld = new THREE.Vector3();
    this._hitLocal = new THREE.Vector3();

    this.materials = createFinishMaterials('obsidian');
    this._initThree();
  }

  _initThree() {
    try {
      const width = Math.max(280, this.viewportEl.clientWidth || 960);
      const height = Math.max(320, this.viewportEl.clientHeight || 620);
      const aspect = width / height;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(computeResponsiveFov(aspect, 38), aspect, 0.1, 100);
      this.camera.position.copy(this.cameraGoalPos);

      this.cssRenderer = new CSS3DRenderer();
      this.cssRenderer.setSize(width, height);
      this.cssRenderer.domElement.className = 'sim-css3d-layer';
      this.cssRenderer.domElement.style.pointerEvents = 'none';
      this.viewportEl.appendChild(this.cssRenderer.domElement);

      this.webglRenderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      this.webglRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.webglRenderer.setSize(width, height);
      this.webglRenderer.setClearColor(0x000000, 0);
      this.webglRenderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.webglRenderer.toneMappingExposure = 1.12;
      this.webglRenderer.domElement.className = 'sim-webgl-layer';
      this.webglRenderer.domElement.style.pointerEvents = 'none';
      this.viewportEl.appendChild(this.webglRenderer.domElement);

      this._envRenderTarget = buildSoftboxEnvironment(this.webglRenderer);
      this.scene.environment = this._envRenderTarget.texture;

      this.studioEnv = new StudioEnvironment(this.scene);
      this.studioEnv.setScene(this.sceneId);

      this.deviceRoot = new THREE.Group();
      this.scene.add(this.deviceRoot);

      this.controls = new OrbitControls(this.camera, this.viewportEl);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.085;
      this.controls.minDistance = 2.2;
      this.controls.maxDistance = 13.5;
      this.controls.maxPolarAngle = Math.PI * 0.9;
      this.controls.minPolarAngle = Math.PI * 0.08;

      this.controls.addEventListener('start', () => {
        this.isCameraAnimating = false;
        this.cancelChoreography();
        this.onFirstInteract?.();
      });

      this._bindSmartPointerRouting();
      this._observeViewport();

      this._lastTime = performance.now();
      this._rafId = requestAnimationFrame((now) => this._tick(now));
    } catch (err) {
      console.warn('HybridStage WebGL init failed; triggering fallback.', err);
      this.onFallback?.(err);
    }
  }

  _bindSmartPointerRouting() {
    this.cssRenderer.domElement.addEventListener('pointerdown', (e) => {
      if (this.interactionMode !== 'smart') return;
      if (e.button !== 0 || e.altKey) return;
      if (e.target.closest('.sim-screen-surface')) {
        e.stopPropagation();
        this.onFirstInteract?.();
      }
    });

    this.cssRenderer.domElement.addEventListener(
      'wheel',
      (e) => {
        if (this.interactionMode !== 'smart') return;
        const scroller = e.target.closest('.app-content-scroll');
        if (scroller && scroller.scrollHeight > scroller.clientHeight) {
          e.stopPropagation();
        }
      },
      { passive: true }
    );
  }

  _observeViewport() {
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.resize());
      this._resizeObserver.observe(this.viewportEl);
    } else {
      window.addEventListener('resize', () => this.resize());
    }

    if (typeof IntersectionObserver !== 'undefined') {
      this._intersectionObserver = new IntersectionObserver(
        (entries) => {
          this.isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0.04 }
      );
      this._intersectionObserver.observe(this.viewportEl);
    }
  }

  resize() {
    if (!this.webglRenderer || !this.cssRenderer || !this.camera) return;
    const width = Math.max(280, this.viewportEl.clientWidth);
    const height = Math.max(300, this.viewportEl.clientHeight);
    const aspect = width / height;

    this.camera.fov = computeResponsiveFov(aspect, 38);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (this.controls) {
      this.controls.minDistance = aspect < 1 ? 2.5 : 2.2;
      this.controls.maxDistance = aspect < 1 ? 15.5 : 13.5;
    }
    this.webglRenderer.setSize(width, height);
    this.cssRenderer.setSize(width, height);
  }

  setFinish(finishId) {
    applyFinishToMaterials(this.materials, finishId);
  }

  setScene(sceneId) {
    const cfg = STAGE_SCENES[sceneId] || STAGE_SCENES['keynote-dark'];
    this.sceneId = cfg.id;
    this.studioEnv?.setScene(cfg.id);
    if (this.activeDeviceId) {
      this.studioEnv?.updateGrounding(this.activeDeviceId, this.currentDeviceState);
    }
  }

  setInteractionMode(mode) {
    this.interactionMode = mode === 'orbit' ? 'orbit' : 'smart';
    this.cssRenderer?.domElement.classList.toggle('is-orbit-lock', this.interactionMode === 'orbit');
    this._updateScreenVisibility();
  }

  setMotionPaused(paused) {
    this.isMotionPaused = Boolean(paused);
    if (this.isMotionPaused) {
      this.cancelChoreography();
    }
  }

  setTurntable(enabled) {
    this.turntableEnabled = Boolean(enabled);
  }

  loadDevice(deviceId, initialState = {}) {
    const builder = BUILDERS[deviceId];
    if (!builder) return null;
    this.cancelChoreography();

    if (this.activeDevice) {
      this.deviceRoot.remove(this.activeDevice.root);
      this.activeDevice.screenSlots.forEach((slot) => {
        slot.domEl.remove();
      });
    }

    this.activeDeviceId = deviceId;
    this.activeDevice = builder(this.materials);
    this.deviceRoot.add(this.activeDevice.root);
    this.deviceRoot.rotation.set(0, 0, 0);

    const spec = getDeviceSpec(deviceId);
    const merged = { ...spec.defaults, ...initialState };
    if (deviceId === 'pixel-phone') {
      merged.orientationProgress = merged.orientation === 'landscape' ? 1 : 0;
    } else if (deviceId === 'android-tablet') {
      merged.orientationProgress = merged.orientation === 'portrait' ? 1 : 0;
    }

    this.currentDeviceState = { ...merged, foldVelocity: 0 };
    this.targetDeviceState = { ...merged };
    this._foldVelocity = 0;
    this.activeDevice.applyState(this.currentDeviceState);
    this.studioEnv?.updateGrounding(deviceId, this.currentDeviceState);

    this.setCameraPreset('hero', true);
    this._updateScreenVisibility();
    this.renderNow();
    return this.activeDevice;
  }

  renderNow() {
    if (!this.webglRenderer || !this.cssRenderer || !this.scene || !this.camera) return;
    this.controls?.update();
    this._updateScreenVisibility();
    this.webglRenderer.render(this.scene, this.camera);
    this.cssRenderer.render(this.scene, this.camera);
  }

  updateDeviceState(patch, instant = false) {
    this.targetDeviceState = { ...this.targetDeviceState, ...patch };
    if (patch.orientation) {
      if (this.activeDeviceId === 'pixel-phone') {
        this.targetDeviceState.orientationProgress = patch.orientation === 'landscape' ? 1 : 0;
      } else if (this.activeDeviceId === 'android-tablet') {
        this.targetDeviceState.orientationProgress = patch.orientation === 'portrait' ? 1 : 0;
      }
    }

    if (instant || this.isMotionPaused) {
      this._foldVelocity = 0;
      this.currentDeviceState = { ...this.targetDeviceState, foldVelocity: 0 };
      this.activeDevice?.applyState(this.currentDeviceState);
      this.studioEnv?.updateGrounding(this.activeDeviceId, this.currentDeviceState);
      this._updateScreenVisibility();
    }
  }

  setCameraPreset(presetName = 'hero', instant = false) {
    const spec = getDeviceSpec(this.activeDeviceId);
    const preset = spec.cameraPresets?.[presetName] || spec.cameraPresets.hero;
    this.cameraGoalPos.set(...preset.position);
    this.cameraGoalTarget.set(...preset.target);

    if (instant || this.isMotionPaused) {
      this.camera.position.copy(this.cameraGoalPos);
      this.controls.target.copy(this.cameraGoalTarget);
      this.controls.update();
      this.isCameraAnimating = false;
    } else {
      this.isCameraAnimating = true;
    }
  }

  cancelChoreography() {
    this._choreoTimers.forEach((id) => clearTimeout(id));
    this._choreoTimers = [];
  }

  /**
   * Plays a multi-step keynote reveal sequence animating state, camera & window mode.
   */
  playChoreography(steps = [], { onStateSync, onWindowState, onDone } = {}) {
    this.cancelChoreography();
    if (!steps.length) return;

    let elapsed = 0;
    steps.forEach((step, idx) => {
      const delay = idx === 0 ? 0 : (elapsed += step.durationMs);
      const timerId = setTimeout(() => {
        const isFirstInstant = idx === 0 && step.durationMs === 0;
        if (step.state) {
          this.updateDeviceState(step.state, isFirstInstant);
          onStateSync?.(step.state);
        }
        if (step.camera) {
          this.setCameraPreset(step.camera, isFirstInstant);
        }
        if (step.windowState) {
          onWindowState?.(step.windowState);
        }
        if (idx === steps.length - 1) {
          onDone?.();
        }
      }, delay);
      this._choreoTimers.push(timerId);
    });
  }

  /**
   * Captures a high-res composite PNG of the WebGL 3D stage over the active backdrop.
   */
  captureSnapshotPng() {
    if (!this.webglRenderer) return null;
    this.renderNow();

    const src = this.webglRenderer.domElement;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = src.width;
    outCanvas.height = src.height;
    const ctx = outCanvas.getContext('2d');

    const isLight = STAGE_SCENES[this.sceneId]?.isLight;
    const grad = ctx.createRadialGradient(
      outCanvas.width * 0.35,
      outCanvas.height * 0.25,
      40,
      outCanvas.width * 0.5,
      outCanvas.height * 0.5,
      outCanvas.width * 0.78
    );
    if (isLight) {
      grad.addColorStop(0, '#f1f5f9');
      grad.addColorStop(1, '#cbd5e1');
    } else {
      grad.addColorStop(0, '#0c1b18');
      grad.addColorStop(0.55, '#070c11');
      grad.addColorStop(1, '#04070a');
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    ctx.drawImage(src, 0, 0);
    return outCanvas.toDataURL('image/png');
  }

  resolveScreenPoint(slot, clientX, clientY) {
    if (!this.camera || !slot?.group || !this.viewportEl) return null;
    const rect = this.viewportEl.getBoundingClientRect();
    this._ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this._raycaster.setFromCamera(this._ndc, this.camera);
    slot.group.getWorldQuaternion(this._worldQuat);
    this._worldNormal.set(0, 0, 1).applyQuaternion(this._worldQuat).normalize();
    slot.group.getWorldPosition(this._worldPos);

    this._plane.setFromNormalAndCoplanarPoint(this._worldNormal, this._worldPos);
    const hit = this._raycaster.ray.intersectPlane(this._plane, this._hitWorld);
    if (!hit) return null;

    this._hitLocal.copy(hit);
    slot.group.worldToLocal(this._hitLocal);

    return {
      x: this._hitLocal.x / slot.cssScale + slot.cssWidthPx / 2,
      y: slot.cssHeightPx / 2 - this._hitLocal.y / slot.cssScale,
    };
  }

  _updateScreenVisibility() {
    if (!this.activeDevice || !this.camera) return;

    this.activeDevice.root.updateMatrixWorld(true);

    this.activeDevice.screenSlots.forEach((slot) => {
      if (slot.forceHidden && !slot.keepWarm) {
        slot.group.visible = false;
        if (slot.cutoutMesh) slot.cutoutMesh.visible = true;
        if (slot.sheenMesh) slot.sheenMesh.visible = true;
        if (slot.trimMesh) slot.trimMesh.visible = true;
        slot.domEl.style.zIndex = '';
        slot.domEl.style.pointerEvents = 'none';
        return;
      }

      slot.group.getWorldQuaternion(this._worldQuat);
      this._worldNormal.set(0, 0, 1).applyQuaternion(this._worldQuat).normalize();
      slot.group.getWorldPosition(this._worldPos);
      this._toCam.copy(this.camera.position).sub(this._worldPos).normalize();

      const dot = this._worldNormal.dot(this._toCam);
      const facing = dot > 0.015;
      const active = facing && !slot.forceHidden;

      slot.group.visible = facing;
      if (slot.cutoutMesh) slot.cutoutMesh.visible = active;
      if (slot.sheenMesh) slot.sheenMesh.visible = active;
      if (slot.trimMesh) slot.trimMesh.visible = active;
      slot.domEl.style.zIndex = active ? '5' : '1';
      slot.domEl.style.pointerEvents = active && this.interactionMode === 'smart' ? 'auto' : 'none';
    });
  }

  _stepDampedState(dt) {
    const defaultFactor = 1 - Math.exp(-9.5 * dt);
    const foldFactor = 1 - Math.exp(-6.2 * dt);
    let dirty = false;
    let frameFoldSpeed = 0;

    ['foldAngle', 'lidAngle', 'orientationProgress', 'crownTurns'].forEach((key) => {
      const target = this.targetDeviceState[key];
      const current = this.currentDeviceState[key];
      if (typeof target === 'number' && typeof current === 'number') {
        const diff = target - current;
        const factor = key === 'foldAngle' ? foldFactor : defaultFactor;
        if (Math.abs(diff) > 0.001) {
          const stepDelta = diff * factor;
          this.currentDeviceState[key] = current + stepDelta;
          if (key === 'foldAngle') {
            frameFoldSpeed = Math.min(1, Math.abs(stepDelta / Math.max(0.008, dt)) / 135);
          }
          dirty = true;
        } else if (current !== target) {
          this.currentDeviceState[key] = target;
          dirty = true;
        }
      }
    });

    // Slower bring-in decay (~800ms) keeps iPhone Duo frosted focus visibly clearing into sharp UI
    if (frameFoldSpeed > this._foldVelocity) {
      this._foldVelocity += (frameFoldSpeed - this._foldVelocity) * Math.min(1, dt * 16);
      dirty = true;
    } else if (this._foldVelocity > 0.002) {
      this._foldVelocity *= Math.exp(-3.2 * dt);
      if (this._foldVelocity < 0.002) this._foldVelocity = 0;
      dirty = true;
    } else if (this._foldVelocity !== 0) {
      this._foldVelocity = 0;
      dirty = true;
    }
    this.currentDeviceState.foldVelocity = this._foldVelocity;

    ['orientation', 'mountMode'].forEach((key) => {
      if (this.targetDeviceState[key] !== this.currentDeviceState[key]) {
        this.currentDeviceState[key] = this.targetDeviceState[key];
        dirty = true;
      }
    });

    if (dirty && this.activeDevice) {
      this.activeDevice.applyState(this.currentDeviceState);
      this.studioEnv?.updateGrounding(this.activeDeviceId, this.currentDeviceState);
    }

    if (this.isCameraAnimating) {
      const camFactor = 1 - Math.exp(-7.5 * dt);
      this.camera.position.lerp(this.cameraGoalPos, camFactor);
      this.controls.target.lerp(this.cameraGoalTarget, camFactor);
      if (
        this.camera.position.distanceToSquared(this.cameraGoalPos) < 0.0004 &&
        this.controls.target.distanceToSquared(this.cameraGoalTarget) < 0.0004
      ) {
        this.camera.position.copy(this.cameraGoalPos);
        this.controls.target.copy(this.cameraGoalTarget);
        this.isCameraAnimating = false;
      }
    }

    if (this.turntableEnabled && !this.isMotionPaused && this.activeDevice) {
      this.deviceRoot.rotation.y += dt * 0.35;
    } else if (!this.turntableEnabled && Math.abs(this.deviceRoot.rotation.y) > 0.001) {
      this.deviceRoot.rotation.y *= 1 - Math.min(0.9, dt * 6);
      if (Math.abs(this.deviceRoot.rotation.y) < 0.002) {
        this.deviceRoot.rotation.y = 0;
      }
    }
  }

  _tick(now) {
    if (this.disposed) return;
    this._rafId = requestAnimationFrame((t) => this._tick(t));

    const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
    this._lastTime = now;

    if (!this.isVisible) return;

    this._stepDampedState(dt);
    this.controls.update();
    this._updateScreenVisibility();

    this.webglRenderer.render(this.scene, this.camera);
    this.cssRenderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.cancelChoreography();
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._resizeObserver?.disconnect();
    this._intersectionObserver?.disconnect();
    this.controls?.dispose();
    this._envRenderTarget?.dispose();
    this.webglRenderer?.dispose();
  }
}
