import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEVICES,
  STAGE_SCENES,
  computeLaptopKinematics,
  computeResponsiveFov,
  computeZFlipKinematics,
  computeZFoldKinematics,
  getRestingFloorY,
} from '../simulator/DeviceCatalog.js';
import {
  DESKTOP_WIDTH,
  WORKSPACE_HEIGHT,
  WindowStateMachine,
} from '../simulator/os/LaptopWindowManager.js';
import {
  APP_DEFINITIONS,
  AppStateStore,
  renderBuiltinAppHtml,
} from '../simulator/apps/BuiltinApps.js';

test('DeviceCatalog includes all 7 expected device form factors with valid presets', () => {
  const ids = DEVICES.map((d) => d.id);
  assert.deepEqual(ids, [
    'z-fold-8',
    'google-book',
    'pixel-phone',
    'android-tablet',
    'android-tv',
    'z-flip',
    'wear-watch',
  ]);
  for (const device of DEVICES) {
    assert.ok(device.cameraPresets.hero, `${device.id} missing hero camera preset`);
    assert.ok(device.cssScale > 0, `${device.id} cssScale must be positive`);
    assert.ok(STAGE_SCENES[device.defaultScene], `${device.id} invalid defaultScene`);
    assert.ok(Array.isArray(device.choreography) && device.choreography.length > 0, `${device.id} missing choreography`);
  }
});

test('getRestingFloorY computes valid ground offsets and wall mode across states', () => {
  const tvStand = getRestingFloorY('android-tv', { mountMode: 'stand' });
  const tvWall = getRestingFloorY('android-tv', { mountMode: 'wall' });
  assert.equal(tvStand.wallMode, false);
  assert.equal(tvWall.wallMode, true);

  const flipOpen = getRestingFloorY('z-flip', { foldAngle: 180 });
  const flipClosed = getRestingFloorY('z-flip', { foldAngle: 0 });
  assert.ok(flipClosed.floorY > flipOpen.floorY);
  assert.ok(flipClosed.shadowScaleZ > flipOpen.shadowScaleZ);
});

test('Z Fold 8 kinematics: flat at 180°, split at 115°, non-intersecting closed cover at 0°', () => {
  const flat = computeZFoldKinematics(180, 0.072, 0.01);
  assert.equal(flat.leftPivotX, 0);
  assert.equal(flat.rightPivotX, 0);
  assert.equal(flat.leftYawRad, 0);
  assert.equal(flat.rightYawRad, 0);
  assert.equal(flat.showUnifiedInner, true);
  assert.equal(flat.showSplitInner, false);

  const flex = computeZFoldKinematics(115, 0.072, 0.01);
  assert.equal(flex.showUnifiedInner, false);
  assert.equal(flex.showSplitInner, true);
  assert.ok(flex.leftYawRad > 0 && flex.rightYawRad < 0);

  const settled = computeZFoldKinematics(168, 0.072, 0.01);
  assert.equal(settled.showUnifiedInner, false);
  assert.equal(settled.showSplitInner, true);

  const shallowBent = computeZFoldKinematics(179, 0.072, 0.01);
  assert.equal(shallowBent.showUnifiedInner, false);
  assert.equal(shallowBent.showSplitInner, true);

  const handoff = computeZFoldKinematics(179.9, 0.072, 0.01);
  assert.equal(handoff.showUnifiedInner, true);
  assert.equal(handoff.showSplitInner, false);

  const folded = computeZFoldKinematics(0, 0.072, 0.01);
  assert.equal(folded.showCover, true);
  assert.equal(folded.showUnifiedInner, false);
  assert.equal(folded.showSplitInner, false);
  // Inner gap separates both wings cleanly by thickness + 2*microGap
  const innerSeparation = folded.rightPivotX - folded.leftPivotX;
  assert.ok(Math.abs(innerSeparation - (0.072 + 0.02)) < 1e-6);
  // Root turns cover display toward camera
  assert.ok(folded.rootYawRad > 1.45);
});

test('Z Flip kinematics: horizontal clamshell opens, flexes, and closes cleanly', () => {
  const flat = computeZFlipKinematics(180, 0.07, 0.01);
  assert.equal(flat.topPivotY, 0);
  assert.equal(flat.bottomPivotY, 0);
  assert.equal(flat.showUnifiedInner, true);

  const flexCam = computeZFlipKinematics(95, 0.07, 0.01);
  assert.equal(flexCam.showSplitInner, true);
  assert.equal(flexCam.showUnifiedInner, false);

  const closed = computeZFlipKinematics(0, 0.07, 0.01);
  assert.equal(closed.showCover, true);
  assert.ok(closed.topPivotY > 0 && closed.bottomPivotY < 0);
  assert.ok(closed.rootPitchRad > 1.45);
});

test('Laptop kinematics hide screen when lid closes and lean back at ergonomic angle', () => {
  const closed = computeLaptopKinematics(0);
  assert.equal(closed.showScreen, false);
  assert.ok(Math.abs(closed.lidPitchRad - Math.PI / 2) < 1e-6);

  const open = computeLaptopKinematics(112);
  assert.equal(open.showScreen, true);
  assert.ok(open.lidPitchRad < 0);
});

test('WindowStateMachine preserves windowed rect across maximize, minimize, and restore', () => {
  const wm = new WindowStateMachine({ x: 120, y: 70, width: 800, height: 520 });
  assert.equal(wm.mode, 'windowed');

  // Resize and move
  wm.setPosition(200, 90);
  wm.resize('se', 60, 40, wm.windowedRect);
  assert.deepEqual(wm.windowedRect, { x: 200, y: 90, width: 860, height: 560 });

  // Maximize -> full workspace
  const maxSnap = wm.maximize();
  assert.equal(maxSnap.mode, 'maximized');
  assert.deepEqual(maxSnap.rect, {
    x: 0,
    y: 0,
    width: DESKTOP_WIDTH,
    height: WORKSPACE_HEIGHT,
  });

  // Restore via toggleMaximize -> returns exact prior windowed rect
  const restoredFromMax = wm.toggleMaximize();
  assert.equal(restoredFromMax.mode, 'windowed');
  assert.deepEqual(restoredFromMax.rect, { x: 200, y: 90, width: 860, height: 560 });

  // Minimize from windowed -> dock restore brings back windowed
  wm.minimize();
  assert.equal(wm.mode, 'minimized');
  const restoredFromMin = wm.restoreFromDock();
  assert.equal(restoredFromMin.mode, 'windowed');
  assert.deepEqual(restoredFromMin.rect, { x: 200, y: 90, width: 860, height: 560 });

  // Minimize from maximized -> dock restore brings back maximized
  wm.maximize();
  wm.minimize();
  const restoredMaxFromDock = wm.restoreFromDock();
  assert.equal(restoredMaxFromDock.mode, 'maximized');

  // Dragging to top edge triggers snapPreview
  wm.restoreToWindowed();
  wm.setPosition(150, 3);
  assert.equal(wm.snapPreview, true);
});

test('AppStateStore & BuiltinApps render all 4 apps across every pane role', () => {
  const store = new AppStateStore();
  assert.equal(store.getState().slotB, false);
  store.dispatchAction('toggle-slot');
  assert.equal(store.getState().slotB, true);
  store.dispatchAction('file-report');
  assert.equal(store.getState().assetReportsFiled, 13);
  store.dispatchAction('toggle-check', 2);
  assert.equal(store.getState().assetChecks[2], true);
  store.dispatchAction('toggle-runtime');
  assert.equal(store.getState().visionUseOnnx, true);

  const roles = ['full', 'split-left', 'split-right', 'cover', 'watch'];
  for (const app of APP_DEFINITIONS) {
    for (const role of roles) {
      const html = renderBuiltinAppHtml(app.id, store.getState(), role, { showMobileChrome: true });
      assert.ok(html.includes('app-viewport'), `${app.id}/${role} missing viewport container`);
      assert.ok(!html.includes('📺') && !html.includes('🏛️'), `${app.id}/${role} should use SVG icons`);
      assert.ok(!/museum|treasury|germany|1\.8/i.test(html), `${app.id}/${role} contains restricted terms`);
    }
    const foldableFull = renderBuiltinAppHtml(app.id, store.getState(), 'full', { showMobileChrome: true, flexAxis: 'horizontal', isFoldable: true });
    assert.ok(foldableFull.includes('app-unified-span'), `${app.id} foldable unified view should render cross-hinge ribbon`);
    const flipTop = renderBuiltinAppHtml(app.id, store.getState(), 'split-left', { showMobileChrome: true, flexAxis: 'vertical', isFoldable: true });
    const flipBottom = renderBuiltinAppHtml(app.id, store.getState(), 'split-right', { showMobileChrome: true, flexAxis: 'vertical', isFoldable: true });
    assert.ok(flipTop.includes('app-flexcam-stage'), `${app.id} Z Flip top half should render FlexCam stage`);
    assert.ok(flipBottom.includes('app-flexcam-deck'), `${app.id} Z Flip bottom half should render FlexCam control deck`);
  }
});

test('computeResponsiveFov preserves desktop FOV and widens smoothly on portrait viewports', () => {
  assert.equal(computeResponsiveFov(16 / 9, 38), 38);
  assert.equal(computeResponsiveFov(1.15, 38), 38);
  const tabletPortrait = computeResponsiveFov(0.75, 38);
  const mobilePortrait = computeResponsiveFov(0.55, 38);
  assert.ok(tabletPortrait > 38 && tabletPortrait < mobilePortrait);
  assert.ok(mobilePortrait <= 66);
});
