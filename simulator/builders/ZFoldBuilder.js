/**
 * ZFoldBuilder.js
 * Builds an articulated Galaxy Z Fold 8 style book foldable with:
 * - Left & Right precision-extruded wings pivoting around a teardrop hinge kinematics curve
 * - Exposed Armor-style brushed metal hinge spine when folded
 * - Outer Cover Screen (auto-turns to face camera at 0 deg)
 * - Dual-half flexible inner screen during folding + unified unbroken inner screen at 180 deg
 * - Rear vertical triple-camera island & physical side buttons
 */

import * as THREE from 'three';
import { computeZFoldKinematics, getDeviceSpec } from '../DeviceCatalog.js?v=13';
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

export function buildZFoldDevice(materials) {
  const spec = getDeviceSpec('z-fold-8');
  const scale = spec.cssScale;

  const innerW = spec.screens.inner.widthPx * scale; // 2.88
  const innerH = spec.screens.inner.heightPx * scale; // 2.56
  const halfInnerW = innerW / 2; // 1.44

  const coverW = spec.screens.cover.widthPx * scale; // 1.36
  const coverH = spec.screens.cover.heightPx * scale; // 2.56

  const wingW = halfInnerW + 0.1; // 1.54
  const wingH = innerH + 0.18; // 2.74
  const thickness = 0.072;

  const root = new THREE.Group();
  root.name = 'device-z-fold-8';

  // Assembly group rotates smoothly when folding so Cover Screen faces camera at 0°
  const assembly = new THREE.Group();
  root.add(assembly);

  const leftPivot = new THREE.Group();
  const rightPivot = new THREE.Group();
  assembly.add(leftPivot, rightPivot);

  // --- Left Wing (Inner Left + Outer Cover Screen; outer aluminum stops shy of fold crease) ---
  const bodyWingW = wingW - 0.024;
  const leftBodyGeom = createWingExtrudeGeometry(bodyWingW, wingH, thickness, [0.14, 0.014, 0.014, 0.14], 0.01);
  const leftBody = new THREE.Mesh(leftBodyGeom, materials.frame);
  leftBody.position.x = -(wingW + 0.024) / 2;
  leftBody.castShadow = true;
  leftBody.receiveShadow = true;
  leftPivot.add(leftBody);

  // Left inner protective black bezel plate extending seamlessly to fold crease
  const leftBezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(wingW - 0.01, wingH - 0.02, [0.125, 0, 0, 0.125]),
    14
  );
  const leftBezel = new THREE.Mesh(leftBezelGeom, materials.bezel);
  leftBezel.position.set(-wingW / 2, 0, 0.0012);
  leftPivot.add(leftBezel);

  // Inner Left Screen Slot (active during folding 14°..176°, overlaps seam minimally to prevent gap)
  const innerLeftSlot = createCutoutScreenSlot({
    id: 'zfold-inner-left',
    widthWorld: halfInnerW + 0.006,
    heightWorld: innerH,
    cssWidthPx: spec.screens.inner.widthPx / 2,
    cssHeightPx: spec.screens.inner.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0.085, 0, 0, 0.085],
  });
  innerLeftSlot.group.position.set(-(halfInnerW - 0.004) / 2, 0, 0.003);
  leftPivot.add(innerLeftSlot.group);

  // Outer Cover Screen Bezel & Slot on -Z face of Left Wing
  const coverBezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(wingW - 0.04, wingH - 0.04, [0.115, 0.025, 0.025, 0.115]),
    14
  );
  const coverBezel = new THREE.Mesh(coverBezelGeom, materials.bezel);
  coverBezel.rotation.y = Math.PI;
  coverBezel.position.set(-wingW / 2, 0, -thickness - 0.001);
  leftPivot.add(coverBezel);

  const coverSlot = createCutoutScreenSlot({
    id: 'zfold-cover',
    widthWorld: coverW,
    heightWorld: coverH,
    cssWidthPx: spec.screens.cover.widthPx,
    cssHeightPx: spec.screens.cover.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0.085, 0.025, 0.025, 0.085],
    trimLip: 0.01,
  });
  coverSlot.group.rotation.y = Math.PI;
  coverSlot.group.position.set(-wingW / 2 + 0.02, 0, -thickness - 0.003);
  leftPivot.add(coverSlot.group);

  const coverCam = createPunchHoleCamera(0.028, materials);
  coverCam.rotation.y = Math.PI;
  coverCam.position.set(-wingW / 2 + 0.02, coverH / 2 - 0.09, -thickness - 0.0045);
  leftPivot.add(coverCam);

  // --- Right Wing (Inner Right + Rear Camera Island + Buttons) ---
  const rightBodyGeom = createWingExtrudeGeometry(bodyWingW, wingH, thickness, [0.014, 0.14, 0.14, 0.014], 0.01);
  const rightBody = new THREE.Mesh(rightBodyGeom, materials.frame);
  rightBody.position.x = (wingW + 0.024) / 2;
  rightBody.castShadow = true;
  rightBody.receiveShadow = true;
  rightPivot.add(rightBody);

  const rightBezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(wingW - 0.01, wingH - 0.02, [0, 0.125, 0.125, 0]),
    14
  );
  const rightBezel = new THREE.Mesh(rightBezelGeom, materials.bezel);
  rightBezel.position.set(wingW / 2, 0, 0.0012);
  rightPivot.add(rightBezel);

  // Inner Right Screen Slot (active during folding 14°..176°)
  const innerRightSlot = createCutoutScreenSlot({
    id: 'zfold-inner-right',
    widthWorld: halfInnerW + 0.006,
    heightWorld: innerH,
    cssWidthPx: spec.screens.inner.widthPx / 2,
    cssHeightPx: spec.screens.inner.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0, 0.085, 0.085, 0],
  });
  innerRightSlot.group.position.set((halfInnerW - 0.004) / 2, 0, 0.003);
  rightPivot.add(innerRightSlot.group);

  // Inner under-display camera dot on right wing
  const innerCam = createPunchHoleCamera(0.024, materials);
  innerCam.position.set(halfInnerW / 2, innerH / 2 - 0.08, 0.005);
  rightPivot.add(innerCam);

  // Matte rear glass plate on Right Wing -Z
  const rearPlateGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(wingW - 0.04, wingH - 0.04, [0.02, 0.12, 0.12, 0.02]),
    14
  );
  const rearPlate = new THREE.Mesh(rearPlateGeom, materials.back);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(wingW / 2, 0, -thickness - 0.001);
  rightPivot.add(rearPlate);

  // Vertical Triple-Camera Island on Right Wing Rear
  const camIsland = createRoundedBar(0.32, 0.92, 0.055, 0.12, materials.frame);
  camIsland.position.set(wingW - 0.3, wingH / 2 - 0.62, -thickness - 0.022);
  rightPivot.add(camIsland);

  const lensYOffsets = [0.28, 0, -0.28];
  lensYOffsets.forEach((ly) => {
    const lens = createCameraLens(0.095, 0.03, materials);
    lens.rotation.y = Math.PI;
    lens.position.set(wingW - 0.3, wingH / 2 - 0.62 + ly, -thickness - 0.052);
    rightPivot.add(lens);
  });

  // LED Flash dot next to camera island
  const flash = new THREE.Mesh(
    new THREE.CircleGeometry(0.028, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  flash.rotation.y = Math.PI;
  flash.position.set(wingW - 0.56, wingH / 2 - 0.42, -thickness - 0.004);
  rightPivot.add(flash);

  // Hardware Volume & Power Buttons along right outer edge + Bottom USB-C & Speaker Grille
  const volBtn = createRoundedBar(0.024, 0.38, 0.026, 0.008, materials.hinge);
  volBtn.position.set(wingW + 0.008, 0.42, -thickness / 2);
  const pwrBtn = createRoundedBar(0.024, 0.22, 0.026, 0.008, materials.hinge);
  pwrBtn.position.set(wingW + 0.008, -0.05, -thickness / 2);
  const usbPort = createUsbCPortAndSpeakers(materials, true);
  usbPort.rotation.x = Math.PI / 2;
  usbPort.position.set(wingW / 2, -wingH / 2 - 0.002, -thickness / 2);
  rightPivot.add(volBtn, pwrBtn, usbPort);

  // Subtle titanium antenna inlays on top & bottom rails
  [-1, 1].forEach((side) => {
    const ant = createRoundedBar(0.016, 0.022, thickness * 0.72, 0.004, materials.back);
    ant.position.set(wingW * 0.75, side * (wingH / 2 - 0.002), -thickness / 2);
    rightPivot.add(ant);
  });

  // --- Unified Unfolded Inner Screen (active when flat >= 176°) ---
  const unifiedInnerSlot = createCutoutScreenSlot({
    id: 'zfold-inner-unified',
    widthWorld: innerW,
    heightWorld: innerH,
    cssWidthPx: spec.screens.inner.widthPx,
    cssHeightPx: spec.screens.inner.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: [0.085, 0.085, 0.085, 0.085],
    trimLip: 0.01,
  });
  unifiedInnerSlot.group.position.set(0, 0, 0.0044);
  assembly.add(unifiedInnerSlot.group);

  // Flexible OLED fold bridge substrate keeps the center crease dark & continuous when flexing
  const creaseBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, innerH - 0.02, 0.004),
    materials.bezel
  );
  creaseBridge.position.set(0, 0, 0.0005);
  assembly.add(creaseBridge);

  const creaseSpecularMesh = createCreaseSpecularStrip(0.044, innerH - 0.14, 'horizontal');
  creaseSpecularMesh.position.set(0, 0, 0.0028);
  assembly.add(creaseSpecularMesh);

  // --- Articulated Armor FlexHinge Spine strictly behind the flexible display (-Z) ---
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0, 0, -thickness * 0.72);
  assembly.add(hingeGroup);

  const hingeSpine = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness * 0.44, thickness * 0.44, wingH - 0.04, 24),
    materials.hinge
  );
  hingeGroup.add(hingeSpine);

  for (let i = -4; i <= 4; i += 1) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(thickness * 0.45, 0.003, 8, 24),
      materials.trimRim
    );
    rib.rotation.x = Math.PI / 2;
    rib.position.y = i * 0.25;
    hingeGroup.add(rib);
  }

  [-1, 1].forEach((endDir) => {
    const tCap = createRoundedBar(0.068, 0.028, thickness * 0.8, 0.007, materials.trimRim);
    tCap.position.set(0, endDir * (wingH / 2 - 0.015), -thickness * 0.14);
    hingeGroup.add(tCap);
  });

  let currentFoldDeg = 180;
  let layoutMode = 'open';
  let hasInitialized = false;

  function applyState(state = {}) {
    if (typeof state.foldAngle === 'number') {
      currentFoldDeg = state.foldAngle;
    }
    const k = computeZFoldKinematics(currentFoldDeg, thickness, 0.01);

    leftPivot.position.x = k.leftPivotX;
    rightPivot.position.x = k.rightPivotX;
    leftPivot.rotation.y = k.leftYawRad;
    rightPivot.rotation.y = k.rightYawRad;
    assembly.rotation.y = k.rootYawRad;

    // Hinge stays behind flexible OLED when open/flexed and sits flush along exterior spine when shut
    const closedFactor = Math.sin(k.halfAngleRad);
    hingeGroup.position.z = -thickness * 0.72 + closedFactor * (thickness * 0.22);
    hingeGroup.scale.set(0.84 + closedFactor * 0.18, 1, 0.84 + closedFactor * 0.18);
    hingeGroup.visible = currentFoldDeg < 179.9;
    creaseBridge.visible = currentFoldDeg >= 14 && currentFoldDeg < 175;

    const nearFlatWarm = currentFoldDeg >= 175;
    unifiedInnerSlot.keepWarm = nearFlatWarm;
    innerLeftSlot.keepWarm = nearFlatWarm;
    innerRightSlot.keepWarm = nearFlatWarm;

    unifiedInnerSlot.forceHidden = !k.showUnifiedInner;
    innerLeftSlot.forceHidden = !k.showSplitInner;
    innerRightSlot.forceHidden = !k.showSplitInner;
    coverSlot.forceHidden = false; // Cover display remains visible when inspecting rear or folded

    // Mid-fold responsive layout transition (148 deg open / 140 deg flex) so UI transforms smoothly before 180
    let nextLayoutMode = layoutMode;
    if (currentFoldDeg >= 148) nextLayoutMode = 'open';
    else if (currentFoldDeg <= 140) nextLayoutMode = 'flex';

    [unifiedInnerSlot, innerLeftSlot, innerRightSlot].forEach((slot) => {
      if (slot?.domEl) slot.domEl.dataset.foldLayout = nextLayoutMode;
    });

    if (hasInitialized && nextLayoutMode !== layoutMode) {
      triggerFoldMorph(
        [innerLeftSlot, innerRightSlot, unifiedInnerSlot],
        nextLayoutMode === 'open' ? 'expand-unified' : 'compress-split',
        820
      );
    }
    layoutMode = nextLayoutMode;
    hasInitialized = true;

    applyFoldDuoVisuals({
      axis: 'horizontal',
      foldDeg: currentFoldDeg,
      velocity: state.foldVelocity || 0,
      splitSlots: [innerLeftSlot, innerRightSlot],
      unifiedSlot: unifiedInnerSlot,
      coverSlot,
      creaseSpecularMesh,
    });
  }

  applyState({ foldAngle: 180 });

  return {
    root,
    screenSlots: [unifiedInnerSlot, innerLeftSlot, innerRightSlot, coverSlot],
    applyState,
    getState: () => ({ foldAngle: currentFoldDeg }),
  };
}
