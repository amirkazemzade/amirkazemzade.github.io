/**
 * ZFlipBuilder.js
 * Builds a Galaxy Z Flip style vertical clamshell foldable with:
 * - Upper & Lower halves pivoting along a horizontal central X-axis hinge
 * - Outer FlexWindow cover screen + dual cameras on Upper Half (upright with hinge at top when closed)
 * - Dual-half flexible inner screen during folding + unified 21:9 inner display at 180 deg
 */

import * as THREE from 'three';
import { computeZFlipKinematics, getDeviceSpec } from '../DeviceCatalog.js?v=13';
import {
  applyFoldDuoVisuals,
  createCameraLens,
  createCreaseSpecularStrip,
  createCustomRoundedRectShape,
  createCutoutScreenSlot,
  createPunchHoleCamera,
  createRoundedBar,
  createUsbCPortAndSpeakers,
  createWingExtrudeGeometry,
  triggerFoldMorph,
} from './GeometryUtils.js?v=13';

export function buildZFlipDevice(materials) {
  const spec = getDeviceSpec('z-flip');
  const scale = spec.cssScale;

  const innerW = spec.screens.inner.widthPx * scale; // 1.52
  const innerH = spec.screens.inner.heightPx * scale; // 3.04
  const halfInnerH = innerH / 2; // 1.52

  const coverW = spec.screens.cover.widthPx * scale; // 1.36
  const coverH = spec.screens.cover.heightPx * scale; // 1.20

  const wingW = innerW + 0.14; // 1.66
  const wingH = halfInnerH + 0.08; // 1.60
  const thickness = 0.07;

  const root = new THREE.Group();
  root.name = 'device-z-flip';

  const assembly = new THREE.Group();
  root.add(assembly);

  const topPivot = new THREE.Group();
  const bottomPivot = new THREE.Group();
  assembly.add(topPivot, bottomPivot);

  // --- Top Half (Inner Top + Outer FlexWindow Cover; metal chassis stops shy of fold crease) ---
  const bodyWingH = wingH - 0.024;
  const topBodyGeom = createWingExtrudeGeometry(wingW, bodyWingH, thickness, [0.16, 0.16, 0.014, 0.014], 0.01);
  const topBody = new THREE.Mesh(topBodyGeom, materials.frame);
  topBody.position.y = (wingH + 0.024) / 2;
  topBody.castShadow = true;
  topBody.receiveShadow = true;
  topPivot.add(topBody);

  const topBezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(wingW - 0.02, wingH - 0.01, [0.145, 0.145, 0, 0]),
    14
  );
  const topBezel = new THREE.Mesh(topBezelGeom, materials.bezel);
  topBezel.position.set(0, wingH / 2, 0.0012);
  topPivot.add(topBezel);

  const innerTopSlot = createCutoutScreenSlot({
    id: 'zflip-inner-top',
    widthWorld: innerW,
    heightWorld: halfInnerH + 0.006,
    cssWidthPx: spec.screens.inner.widthPx,
    cssHeightPx: spec.screens.inner.heightPx / 2,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0.105, 0.105, 0, 0],
  });
  innerTopSlot.group.position.set(0, (halfInnerH - 0.004) / 2, 0.003);
  topPivot.add(innerTopSlot.group);

  const innerCam = createPunchHoleCamera(0.026, materials);
  innerCam.position.set(0, halfInnerH - 0.085, 0.0045);
  topPivot.add(innerCam);

  // Outer Cover Bezel & FlexWindow on -Z face of Top Half
  // Rotated Math.PI around X so when folded + root pitches +90° around X, hinge is at TOP and text is upright!
  const coverPlate = new THREE.Mesh(topBezelGeom, materials.bezel);
  coverPlate.rotation.y = Math.PI;
  coverPlate.position.set(0, wingH / 2, -thickness - 0.001);
  topPivot.add(coverPlate);

  const coverSlot = createCutoutScreenSlot({
    id: 'zflip-cover',
    widthWorld: coverW,
    heightWorld: coverH,
    cssWidthPx: spec.screens.cover.widthPx,
    cssHeightPx: spec.screens.cover.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0.1, 0.1, 0.1, 0.1],
    trimLip: 0.01,
  });
  coverSlot.group.rotation.x = Math.PI;
  coverSlot.group.position.set(0, wingH / 2 - 0.08, -thickness - 0.0032);
  topPivot.add(coverSlot.group);

  // Dual external lenses sitting near the bottom edge of open top half (top edge when closed)
  [-0.45, -0.18].forEach((lx) => {
    const lens = createCameraLens(0.08, 0.024, materials);
    lens.rotation.y = Math.PI;
    lens.position.set(lx, wingH - 0.18, -thickness - 0.012);
    topPivot.add(lens);
  });

  // --- Bottom Half ---
  const bottomBodyGeom = createWingExtrudeGeometry(wingW, bodyWingH, thickness, [0.014, 0.014, 0.16, 0.16], 0.01);
  const bottomBody = new THREE.Mesh(bottomBodyGeom, materials.frame);
  bottomBody.position.y = -(wingH + 0.024) / 2;
  bottomBody.castShadow = true;
  bottomBody.receiveShadow = true;
  bottomPivot.add(bottomBody);

  const bottomBezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(wingW - 0.02, wingH - 0.01, [0, 0, 0.145, 0.145]),
    14
  );
  const bottomBezel = new THREE.Mesh(bottomBezelGeom, materials.bezel);
  bottomBezel.position.set(0, -wingH / 2, 0.0012);
  bottomPivot.add(bottomBezel);

  const innerBottomSlot = createCutoutScreenSlot({
    id: 'zflip-inner-bottom',
    widthWorld: innerW,
    heightWorld: halfInnerH + 0.006,
    cssWidthPx: spec.screens.inner.widthPx,
    cssHeightPx: spec.screens.inner.heightPx / 2,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0, 0, 0.105, 0.105],
  });
  innerBottomSlot.group.position.set(0, -(halfInnerH - 0.004) / 2, 0.003);
  bottomPivot.add(innerBottomSlot.group);

  const rearBottomPlate = new THREE.Mesh(bottomBezelGeom, materials.back);
  rearBottomPlate.rotation.y = Math.PI;
  rearBottomPlate.position.set(0, -wingH / 2, -thickness - 0.001);
  const flipUsb = createUsbCPortAndSpeakers(materials, true);
  flipUsb.rotation.x = Math.PI / 2;
  flipUsb.position.set(0, -wingH - 0.002, -thickness / 2);
  bottomPivot.add(rearBottomPlate, flipUsb);

  // Unified Unfolded Screen (active at >= 176°)
  const unifiedInnerSlot = createCutoutScreenSlot({
    id: 'zflip-inner-unified',
    widthWorld: innerW,
    heightWorld: innerH,
    cssWidthPx: spec.screens.inner.widthPx,
    cssHeightPx: spec.screens.inner.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0.105, 0.105, 0.105, 0.105],
    trimLip: 0.01,
  });
  unifiedInnerSlot.group.position.set(0, 0, 0.0044);
  assembly.add(unifiedInnerSlot.group);

  // Flexible OLED horizontal fold bridge keeps crease black & continuous during FlexCam
  const creaseBridge = new THREE.Mesh(
    new THREE.BoxGeometry(innerW - 0.02, 0.044, 0.004),
    materials.bezel
  );
  creaseBridge.position.set(0, 0, 0.0005);
  assembly.add(creaseBridge);

  const creaseSpecularMesh = createCreaseSpecularStrip(innerW - 0.14, 0.044, 'vertical');
  creaseSpecularMesh.position.set(0, 0, 0.0028);
  assembly.add(creaseSpecularMesh);

  // Horizontal Hinge Spine recessed strictly behind flexible display (-Z)
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0, 0, -thickness * 0.72);
  assembly.add(hingeGroup);

  const hingeSpine = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness * 0.44, thickness * 0.44, wingW - 0.04, 24),
    materials.hinge
  );
  hingeSpine.rotation.z = Math.PI / 2;
  hingeGroup.add(hingeSpine);

  for (let i = -3; i <= 3; i += 1) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(thickness * 0.45, 0.003, 8, 20),
      materials.trimRim
    );
    rib.rotation.y = Math.PI / 2;
    rib.position.x = i * 0.2;
    hingeGroup.add(rib);
  }

  [-1, 1].forEach((endDir) => {
    const cap = createRoundedBar(0.028, 0.068, thickness * 0.8, 0.007, materials.trimRim);
    cap.position.set(endDir * (wingW / 2 - 0.015), 0, -thickness * 0.14);
    hingeGroup.add(cap);
  });

  let currentFoldDeg = 180;
  let layoutMode = 'open';
  let hasInitialized = false;

  function applyState(state = {}) {
    if (typeof state.foldAngle === 'number') {
      currentFoldDeg = state.foldAngle;
    }
    const k = computeZFlipKinematics(currentFoldDeg, thickness, 0.01);

    topPivot.position.y = k.topPivotY;
    bottomPivot.position.y = k.bottomPivotY;
    topPivot.rotation.x = k.topPitchRad;
    bottomPivot.rotation.x = k.bottomPitchRad;
    assembly.rotation.x = k.rootPitchRad;

    const closedFactor = Math.sin(k.halfAngleRad);
    hingeGroup.position.z = -thickness * 0.72 + closedFactor * (thickness * 0.22);
    hingeGroup.scale.set(1, 0.84 + closedFactor * 0.18, 0.84 + closedFactor * 0.18);
    hingeGroup.visible = currentFoldDeg < 179.9;
    creaseBridge.visible = currentFoldDeg >= 14 && currentFoldDeg < 175;

    // Keep closed pocket square centered vertically
    assembly.position.y = closedFactor * (wingH * 0.48);

    const nearFlatWarm = currentFoldDeg >= 175;
    unifiedInnerSlot.keepWarm = nearFlatWarm;
    innerTopSlot.keepWarm = nearFlatWarm;
    innerBottomSlot.keepWarm = nearFlatWarm;

    unifiedInnerSlot.forceHidden = !k.showUnifiedInner;
    innerTopSlot.forceHidden = !k.showSplitInner;
    innerBottomSlot.forceHidden = !k.showSplitInner;
    coverSlot.forceHidden = false;

    let nextLayoutMode = layoutMode;
    if (currentFoldDeg >= 148) nextLayoutMode = 'open';
    else if (currentFoldDeg <= 140) nextLayoutMode = 'flex';

    [unifiedInnerSlot, innerTopSlot, innerBottomSlot].forEach((slot) => {
      if (slot?.domEl) slot.domEl.dataset.foldLayout = nextLayoutMode;
    });

    if (hasInitialized && nextLayoutMode !== layoutMode) {
      triggerFoldMorph(
        [innerTopSlot, innerBottomSlot, unifiedInnerSlot],
        nextLayoutMode === 'open' ? 'expand-unified' : 'compress-split',
        820
      );
    }
    layoutMode = nextLayoutMode;
    hasInitialized = true;

    applyFoldDuoVisuals({
      axis: 'vertical',
      foldDeg: currentFoldDeg,
      velocity: state.foldVelocity || 0,
      splitSlots: [innerTopSlot, innerBottomSlot],
      unifiedSlot: unifiedInnerSlot,
      coverSlot,
      creaseSpecularMesh,
    });
  }

  applyState({ foldAngle: 180 });

  return {
    root,
    screenSlots: [unifiedInnerSlot, innerTopSlot, innerBottomSlot, coverSlot],
    applyState,
    getState: () => ({ foldAngle: currentFoldDeg }),
  };
}
