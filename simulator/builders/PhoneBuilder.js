/**
 * PhoneBuilder.js
 * Builds a Pixel-inspired flagship Android slab phone with:
 * - Precision extruded metallic frame + dark glass front bezel
 * - Top-center punch-hole camera punching cleanly in front of the WebGL cutout
 * - Iconic rear horizontal camera visor bar with triple optics & LED flash
 * - Smooth Portrait <-> Landscape orientation animation with responsive CSS reflow
 */

import * as THREE from 'three';
import { getDeviceSpec } from '../DeviceCatalog.js?v=14';
import {
  createCameraLens,
  createCustomRoundedRectShape,
  createCutoutScreenSlot,
  createPunchHoleCamera,
  createRoundedBar,
  createUsbCPortAndSpeakers,
  createWingExtrudeGeometry,
} from './GeometryUtils.js?v=14';

export function buildPhoneDevice(materials) {
  const spec = getDeviceSpec('pixel-phone');
  const scale = spec.cssScale;
  const cssW = spec.screens.main.widthPx; // 390
  const cssH = spec.screens.main.heightPx; // 844

  const screenW = cssW * scale; // 1.56
  const screenH = cssH * scale; // 3.376
  const bodyW = screenW + 0.14; // 1.70
  const bodyH = screenH + 0.16; // 3.536
  const thickness = 0.13;

  const root = new THREE.Group();
  root.name = 'device-pixel-phone';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Outer metallic chassis (front face at z = 0, back at z = -thickness)
  const chassisGeom = createWingExtrudeGeometry(bodyW, bodyH, thickness, [0.18, 0.18, 0.18, 0.18], 0.015);
  const chassis = new THREE.Mesh(chassisGeom, materials.frame);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Front glass bezel plate
  const bezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(bodyW - 0.04, bodyH - 0.04, [0.16, 0.16, 0.16, 0.16]),
    14
  );
  const frontBezel = new THREE.Mesh(bezelGeom, materials.bezel);
  frontBezel.position.z = 0.0014;
  bodyGroup.add(frontBezel);

  // Screen Cutout Slot
  const mainSlot = createCutoutScreenSlot({
    id: 'phone-main',
    widthWorld: screenW,
    heightWorld: screenH,
    cssWidthPx: cssW,
    cssHeightPx: cssH,
    cssScale: scale,
    materials,
    cornerRadiusWorld: 0.125,
    trimLip: 0.01,
  });
  mainSlot.group.position.z = 0.0032;
  bodyGroup.add(mainSlot.group);

  // Top-center punch-hole front camera
  const frontCam = createPunchHoleCamera(0.032, materials);
  frontCam.position.set(0, screenH / 2 - 0.095, 0.005);
  bodyGroup.add(frontCam);

  // Side volume + power buttons, bottom USB-C + speaker grille, & rail antenna bands
  const powerBtn = createRoundedBar(0.024, 0.24, 0.032, 0.008, materials.hinge);
  powerBtn.position.set(bodyW / 2 + 0.008, 0.45, -thickness / 2);
  const volBtn = createRoundedBar(0.024, 0.42, 0.032, 0.008, materials.hinge);
  volBtn.position.set(bodyW / 2 + 0.008, 0.02, -thickness / 2);
  const usbBottom = createUsbCPortAndSpeakers(materials, true);
  usbBottom.rotation.x = Math.PI / 2;
  usbBottom.position.set(0, -bodyH / 2 - 0.002, -thickness / 2);
  bodyGroup.add(powerBtn, volBtn, usbBottom);

  [-1, 1].forEach((side) => {
    const antBand = createRoundedBar(0.016, 0.022, thickness * 0.72, 0.004, materials.back);
    antBand.position.set(side * (bodyW / 2 - 0.002), -bodyH * 0.34, -thickness / 2);
    bodyGroup.add(antBand);
  });

  // Matte rear glass plate
  const rearPlate = new THREE.Mesh(bezelGeom, materials.back);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.z = -thickness - 0.001;
  bodyGroup.add(rearPlate);

  // Iconic horizontal Pixel camera visor bar
  const visorBar = createRoundedBar(bodyW + 0.02, 0.36, 0.072, 0.08, materials.hinge);
  visorBar.position.set(0, bodyH * 0.26, -thickness - 0.028);
  bodyGroup.add(visorBar);

  const visorGlass = createRoundedBar(bodyW - 0.16, 0.25, 0.016, 0.06, materials.bezel);
  visorGlass.position.set(0, bodyH * 0.26, -thickness - 0.062);
  bodyGroup.add(visorGlass);

  [-0.42, -0.08, 0.26].forEach((lx) => {
    const lens = createCameraLens(0.082, 0.025, materials);
    lens.rotation.y = Math.PI;
    lens.position.set(lx, bodyH * 0.26, -thickness - 0.068);
    bodyGroup.add(lens);
  });

  const flashDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.028, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  flashDot.rotation.y = Math.PI;
  flashDot.position.set(0.54, bodyH * 0.26, -thickness - 0.072);
  bodyGroup.add(flashDot);

  let orientation = 'portrait';
  let orientationProgress = 0; // 0 = portrait, 1 = landscape

  function applyState(state = {}) {
    if (typeof state.orientation === 'string') {
      orientation = state.orientation;
      if (typeof state.orientationProgress !== 'number') {
        orientationProgress = orientation === 'landscape' ? 1 : 0;
      }
    }
    if (typeof state.orientationProgress === 'number') {
      orientationProgress = Math.max(0, Math.min(1, state.orientationProgress));
    }

    bodyGroup.rotation.z = -orientationProgress * (Math.PI / 2);

    const isLandscapeView = orientationProgress >= 0.5;
    mainSlot.cssObject.rotation.z = isLandscapeView ? Math.PI / 2 : 0;
    mainSlot.domEl.style.width = `${isLandscapeView ? cssH : cssW}px`;
    mainSlot.domEl.style.height = `${isLandscapeView ? cssW : cssH}px`;
    mainSlot.domEl.dataset.orientation = isLandscapeView ? 'landscape' : 'portrait';
  }

  applyState({ orientation: 'portrait', orientationProgress: 0 });

  return {
    root,
    screenSlots: [mainSlot],
    applyState,
    getState: () => ({ orientation, orientationProgress }),
  };
}
