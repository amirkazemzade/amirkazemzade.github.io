/**
 * TvKioskBuilder.js
 * Builds a 16:9 Android TV / Digital Signage Kiosk display with:
 * - Ultra-slim metallic bezel + chin status LED accent
 * - Rear VESA mounting plate & electronics housing
 * - Toggleable dual angled tabletop legs ('stand') vs flush wall mount ('wall')
 */

import * as THREE from 'three';
import { getDeviceSpec } from '../DeviceCatalog.js?v=14';
import {
  createCustomRoundedRectShape,
  createCutoutScreenSlot,
  createRoundedBar,
  createWingExtrudeGeometry,
  getTvBiasTexture,
} from './GeometryUtils.js?v=14';

export function buildTvKioskDevice(materials) {
  const spec = getDeviceSpec('android-tv');
  const scale = spec.cssScale;
  const cssW = spec.screens.main.widthPx; // 1280
  const cssH = spec.screens.main.heightPx; // 720

  const screenW = cssW * scale; // 4.608
  const screenH = cssH * scale; // 2.592
  const bodyW = screenW + 0.14; // 4.748
  const bodyH = screenH + 0.18; // 2.772
  const thickness = 0.08;

  const root = new THREE.Group();
  root.name = 'device-android-tv';

  const assembly = new THREE.Group();
  assembly.position.y = 0.18;
  root.add(assembly);

  // Outer panel chassis
  const panelGeom = createWingExtrudeGeometry(bodyW, bodyH, thickness, [0.04, 0.04, 0.04, 0.04], 0.008);
  const panel = new THREE.Mesh(panelGeom, materials.frame);
  panel.castShadow = true;
  panel.receiveShadow = true;
  assembly.add(panel);

  const bezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(bodyW - 0.03, bodyH - 0.03, [0.03, 0.03, 0.03, 0.03]),
    10
  );
  const frontBezel = new THREE.Mesh(bezelGeom, materials.bezel);
  frontBezel.position.z = 0.0014;
  assembly.add(frontBezel);

  // 16:9 Display Slot with Metallic Trim
  const mainSlot = createCutoutScreenSlot({
    id: 'tv-main',
    widthWorld: screenW,
    heightWorld: screenH,
    cssWidthPx: cssW,
    cssHeightPx: cssH,
    cssScale: scale,
    materials,
    cornerRadiusWorld: 0.015,
    trimLip: 0.012,
  });
  mainSlot.group.position.set(0, 0.015, 0.0032);
  assembly.add(mainSlot.group);

  // Ambilight / Bias Lighting Halo behind rear panel
  const biasHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyW * 1.32, bodyH * 1.38),
    new THREE.MeshBasicMaterial({
      map: getTvBiasTexture(),
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  biasHalo.position.set(0, 0, -thickness - 0.11);
  assembly.add(biasHalo);

  // Bottom chin emerald signage status LED
  const statusLed = createRoundedBar(0.24, 0.018, 0.014, 0.006, materials.ledAccent);
  statusLed.position.set(0, -bodyH / 2 + 0.042, 0.004);
  assembly.add(statusLed);

  // Rear SoC housing & VESA plate
  const rearBox = createRoundedBar(bodyW * 0.56, bodyH * 0.48, 0.1, 0.04, materials.back);
  rearBox.position.set(0, -0.18, -thickness - 0.04);
  assembly.add(rearBox);

  const vesaPlate = createRoundedBar(0.76, 0.76, 0.025, 0.02, materials.hinge);
  vesaPlate.position.set(0, 0.08, -thickness - 0.095);
  assembly.add(vesaPlate);

  // Tabletop Stand Legs Group
  const standGroup = new THREE.Group();
  assembly.add(standGroup);

  [-1.55, 1.55].forEach((lx) => {
    const legPost = createRoundedBar(0.065, 0.42, 0.065, 0.015, materials.hinge);
    legPost.position.set(lx, -bodyH / 2 - 0.16, -thickness / 2);
    legPost.rotation.z = lx < 0 ? 0.16 : -0.16;

    const legFoot = createRoundedBar(0.075, 0.045, 0.84, 0.018, materials.hinge);
    legFoot.position.set(lx * 1.03, -bodyH / 2 - 0.36, 0.02);

    standGroup.add(legPost, legFoot);
  });

  // Wall Mount Bracket Group (shown in 'wall' mode)
  const wallGroup = new THREE.Group();
  const wallArm = createRoundedBar(1.2, 0.16, 0.16, 0.02, materials.hinge);
  wallArm.position.set(0, 0.08, -thickness - 0.16);
  wallGroup.add(wallArm);
  wallGroup.visible = false;
  assembly.add(wallGroup);

  let mountMode = 'stand';

  function applyState(state = {}) {
    if (state.mountMode === 'stand' || state.mountMode === 'wall') {
      mountMode = state.mountMode;
    }
    const isStand = mountMode === 'stand';
    standGroup.visible = isStand;
    wallGroup.visible = !isStand;
    assembly.position.y = isStand ? 0.18 : 0;
  }

  applyState({ mountMode: 'stand' });

  return {
    root,
    screenSlots: [mainSlot],
    applyState,
    getState: () => ({ mountMode }),
  };
}
