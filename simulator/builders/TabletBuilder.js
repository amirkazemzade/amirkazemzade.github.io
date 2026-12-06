/**
 * TabletBuilder.js
 * Builds an Android Pixel-style large-screen tablet with:
 * - Symmetrical anodized bezel frame + rear magnetic pogo pins
 * - Corner dual camera bump + landscape camera dot
 * - Smooth Landscape <-> Portrait rotation with automatic CSS container reflow
 */

import * as THREE from 'three';
import { getDeviceSpec } from '../DeviceCatalog.js?v=13';
import {
  createCameraLens,
  createCustomRoundedRectShape,
  createCutoutScreenSlot,
  createPunchHoleCamera,
  createRoundedBar,
  createUsbCPortAndSpeakers,
  createWingExtrudeGeometry,
} from './GeometryUtils.js?v=13';

export function buildTabletDevice(materials) {
  const spec = getDeviceSpec('android-tablet');
  const scale = spec.cssScale;
  const cssW = spec.screens.main.widthPx; // 960
  const cssH = spec.screens.main.heightPx; // 620

  const screenW = cssW * scale; // 3.84
  const screenH = cssH * scale; // 2.48
  const bodyW = screenW + 0.24; // 4.08
  const bodyH = screenH + 0.24; // 2.72
  const thickness = 0.11;

  const root = new THREE.Group();
  root.name = 'device-android-tablet';

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const chassisGeom = createWingExtrudeGeometry(bodyW, bodyH, thickness, [0.16, 0.16, 0.16, 0.16], 0.015);
  const chassis = new THREE.Mesh(chassisGeom, materials.frame);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  const bezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(bodyW - 0.04, bodyH - 0.04, [0.14, 0.14, 0.14, 0.14]),
    14
  );
  const frontBezel = new THREE.Mesh(bezelGeom, materials.bezel);
  frontBezel.position.z = 0.0014;
  bodyGroup.add(frontBezel);

  const mainSlot = createCutoutScreenSlot({
    id: 'tablet-main',
    widthWorld: screenW,
    heightWorld: screenH,
    cssWidthPx: cssW,
    cssHeightPx: cssH,
    cssScale: scale,
    materials,
    cornerRadiusWorld: 0.09,
    trimLip: 0.012,
  });
  mainSlot.group.position.z = 0.0032;
  bodyGroup.add(mainSlot.group);

  const usbRight = createUsbCPortAndSpeakers(materials, true);
  usbRight.rotation.y = Math.PI / 2;
  usbRight.position.set(bodyW / 2 + 0.002, 0, -thickness / 2);
  bodyGroup.add(usbRight);

  // Landscape front camera centered in top bezel
  const frontCam = createPunchHoleCamera(0.024, materials);
  frontCam.position.set(0, bodyH / 2 - 0.06, 0.0045);
  bodyGroup.add(frontCam);

  // Rear matte surface
  const rearPlate = new THREE.Mesh(bezelGeom, materials.back);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.z = -thickness - 0.001;
  bodyGroup.add(rearPlate);

  // Corner rear camera module (symmetrical brushed frame + dark glass island + dual optics & LED flash)
  const camCenterX = bodyW / 2 - 0.34;
  const camCenterY = bodyH / 2 - 0.44;
  const camModule = createRoundedBar(0.27, 0.56, 0.036, 0.09, materials.hinge);
  camModule.position.set(camCenterX, camCenterY, -thickness - 0.015);
  const camGlass = createRoundedBar(0.22, 0.51, 0.014, 0.07, materials.bezel);
  camGlass.position.set(camCenterX, camCenterY, -thickness - 0.03);
  bodyGroup.add(camModule, camGlass);

  [0.13, -0.05].forEach((offsetY, i) => {
    const rearLens = createCameraLens(i === 0 ? 0.072 : 0.058, 0.02, materials);
    rearLens.rotation.y = Math.PI;
    rearLens.position.set(camCenterX, camCenterY + offsetY, -thickness - 0.036);
    bodyGroup.add(rearLens);
  });

  const rearFlash = new THREE.Mesh(
    new THREE.CircleGeometry(0.024, 16),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  rearFlash.rotation.y = Math.PI;
  rearFlash.position.set(camCenterX, camCenterY - 0.18, -thickness - 0.039);
  bodyGroup.add(rearFlash);

  // Magnetic pogo charging pins on back center
  [-0.12, -0.04, 0.04, 0.12].forEach((px) => {
    const pin = new THREE.Mesh(
      new THREE.CircleGeometry(0.016, 12),
      materials.hinge
    );
    pin.rotation.y = Math.PI;
    pin.position.set(px, -0.25, -thickness - 0.003);
    bodyGroup.add(pin);
  });

  let orientation = 'landscape';
  let orientationProgress = 0; // 0 = landscape, 1 = portrait

  function applyState(state = {}) {
    if (typeof state.orientation === 'string') {
      orientation = state.orientation;
      if (typeof state.orientationProgress !== 'number') {
        orientationProgress = orientation === 'portrait' ? 1 : 0;
      }
    }
    if (typeof state.orientationProgress === 'number') {
      orientationProgress = Math.max(0, Math.min(1, state.orientationProgress));
    }

    bodyGroup.rotation.z = orientationProgress * (Math.PI / 2);

    const isPortraitView = orientationProgress >= 0.5;
    mainSlot.cssObject.rotation.z = isPortraitView ? -Math.PI / 2 : 0;
    mainSlot.domEl.style.width = `${isPortraitView ? cssH : cssW}px`;
    mainSlot.domEl.style.height = `${isPortraitView ? cssW : cssH}px`;
    mainSlot.domEl.dataset.orientation = isPortraitView ? 'portrait' : 'landscape';
  }

  applyState({ orientation: 'landscape', orientationProgress: 0 });

  return {
    root,
    screenSlots: [mainSlot],
    applyState,
    getState: () => ({ orientation, orientationProgress }),
  };
}
