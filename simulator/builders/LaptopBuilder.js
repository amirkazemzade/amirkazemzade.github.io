/**
 * LaptopBuilder.js
 * Builds an articulated Google Pixelbook / Chromebook style laptop with:
 * - Sculpted tapered aluminum unibody wedge base deck + front status LED
 * - Recessed keyboard well with 70 instanced chiclet keys + backlit QWERTY legend overlay
 * - Flanking speaker grilles + dual side USB-C ports + etched glass trackpad
 * - Rear cylindrical clutch hinge barrel + lid pivoting 0 deg (closed) to 135 deg
 * - High-DPI 3:2 display with metallic chamfer trim lip
 */

import * as THREE from 'three';
import { computeLaptopKinematics, getDeviceSpec } from '../DeviceCatalog.js?v=13';
import {
  createCustomRoundedRectShape,
  createCutoutScreenSlot,
  createPunchHoleCamera,
  createRoundedBar,
  createUsbCPortAndSpeakers,
  createWingExtrudeGeometry,
  getKeyboardLegendTexture,
} from './GeometryUtils.js?v=13';

function createWedgeBaseGeometry(width, depth, rearT, frontT) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -rearT);
  shape.lineTo(depth, -frontT);
  shape.lineTo(depth, 0);
  shape.lineTo(0, 0);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.015,
    bevelSegments: 3,
  });
  // Extrude runs along +Z; rotate -90 deg around Y so X is width and Z runs [0..depth]
  geom.translate(0, 0, -(width - 0.04) / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

function createPixelLightbar(width, height, depth, radius) {
  const group = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x090d14,
    roughness: 0.16,
    metalness: 0.42,
  });
  const housing = createRoundedBar(width, height, depth, radius, housingMat);
  group.add(housing);

  // Signature 4-color segmented Google Pixel lightbar (#4285F4, #EA4335, #FBBC05, #34A853)
  const palette = [0x4285f4, 0xea4335, 0xfbbc05, 0x34a853];
  const innerW = width - radius * 2.2;
  const gap = width * 0.018;
  const segW = (innerW - gap * (palette.length - 1)) / palette.length;
  const segH = height * 0.62;
  const startX = -innerW / 2 + segW / 2;

  palette.forEach((hex, idx) => {
    const segMat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 1.55,
      roughness: 0.18,
      metalness: 0.08,
    });
    const seg = createRoundedBar(segW, segH, depth * 0.55, Math.min(radius, segH * 0.45), segMat);
    seg.position.set(startX + idx * (segW + gap), 0, depth * 0.28);
    group.add(seg);
  });

  return group;
}

export function buildLaptopDevice(materials) {
  const spec = getDeviceSpec('google-book');
  const scale = spec.cssScale;

  const screenW = spec.screens.main.widthPx * scale; // ~4.224
  const screenH = spec.screens.main.heightPx * scale; // ~2.772

  const lidW = screenW + 0.24; // 4.464
  const lidH = screenH + 0.24; // 3.012
  const lidT = 0.055;

  const baseW = lidW;
  const baseD = lidH;

  const root = new THREE.Group();
  root.name = 'device-google-book';

  const assembly = new THREE.Group();
  // Keyboard/base deck geometrically centered on architectural desk (Z: [-baseD/2 .. +baseD/2])
  assembly.position.set(0, -1.32, -baseD / 2);
  root.add(assembly);

  // --- Sculpted Unibody Wedge Base Deck ---
  const wedgeGeom = createWedgeBaseGeometry(baseW, baseD, 0.125, 0.068);
  const baseSlab = new THREE.Mesh(wedgeGeom, materials.frame);
  baseSlab.castShadow = true;
  baseSlab.receiveShadow = true;
  assembly.add(baseSlab);

  // Recessed dark keyboard well
  const keyWellW = baseW - 0.72;
  const keyWellD = 1.36;
  const keyWell = createRoundedBar(keyWellW, 0.012, keyWellD, 0.018, materials.bezel);
  keyWell.position.set(0, 0.002, 1.05);
  assembly.add(keyWell);

  // Instanced Chiclet Keyboard Keys (5 rows x 14 cols)
  const rows = 5;
  const cols = 14;
  const stepX = 0.258;
  const stepZ = 0.254;
  const keyGeom = new THREE.BoxGeometry(0.224, 0.022, 0.202);
  const keyMat = new THREE.MeshStandardMaterial({
    color: 0x161d26,
    roughness: 0.55,
    metalness: 0.18,
  });
  const keysMesh = new THREE.InstancedMesh(keyGeom, keyMat, rows * cols);
  const dummy = new THREE.Object3D();
  let idx = 0;
  const startX = -((cols - 1) * stepX) / 2;
  const startZ = 0.535;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      let scaleX = 1;
      if (r === rows - 1 && c >= 4 && c <= 8) {
        scaleX = c === 6 ? 4.8 : 0;
      }
      dummy.position.set(startX + c * stepX, 0.014, startZ + r * stepZ);
      dummy.scale.set(scaleX, 1, 1);
      dummy.updateMatrix();
      keysMesh.setMatrixAt(idx, dummy.matrix);
      idx += 1;
    }
  }
  keysMesh.instanceMatrix.needsUpdate = true;
  assembly.add(keysMesh);

  // Backlit QWERTY Legend Overlay aligned to exact InstancedMesh grid
  const legendTex = getKeyboardLegendTexture();
  const legendOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(cols * stepX, rows * stepZ),
    new THREE.MeshStandardMaterial({
      map: legendTex,
      emissiveMap: legendTex,
      emissive: new THREE.Color(0xdbeafe),
      emissiveIntensity: 0.45,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
    })
  );
  legendOverlay.rotation.x = -Math.PI / 2;
  legendOverlay.position.set(0, 0.0265, startZ + ((rows - 1) * stepZ) / 2);
  assembly.add(legendOverlay);

  // Flanking Left & Right Micro-Perforated Speaker Grilles
  [-1, 1].forEach((side) => {
    const grille = createRoundedBar(0.2, 0.008, 1.18, 0.01, materials.back);
    grille.position.set(side * (baseW / 2 - 0.19), 0.006, 1.05);
    assembly.add(grille);
  });

  // Left & Right Side USB-C Ports
  [-1, 1].forEach((side) => {
    const usb = createUsbCPortAndSpeakers(materials, false);
    usb.rotation.y = side * (Math.PI / 2);
    usb.position.set(side * (baseW / 2 + 0.01), -0.048, 0.45);
    assembly.add(usb);
  });

  // Etched Glass Trackpad
  const trackpad = createRoundedBar(1.42, 0.01, 0.9, 0.022, materials.back);
  trackpad.position.set(0, 0.003, 2.34);
  assembly.add(trackpad);

  // Front thumb-lift bezel recess + signature Google Book 4-color lightbar strip
  const thumbGroove = createRoundedBar(0.84, 0.026, 0.032, 0.01, materials.hinge);
  thumbGroove.position.set(0, -0.024, baseD + 0.005);
  const frontLightbar = createPixelLightbar(0.62, 0.016, 0.012, 0.005);
  frontLightbar.position.set(0, -0.024, baseD + 0.019);
  assembly.add(thumbGroove, frontLightbar);

  // Rear cylindrical clutch hinge barrel
  const hingeBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, baseW - 0.45, 24),
    materials.hinge
  );
  hingeBarrel.rotation.z = Math.PI / 2;
  hingeBarrel.position.set(0, 0.018, 0.03);
  assembly.add(hingeBarrel);

  // --- Articulated Lid Pivot ---
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.022, 0.03);
  assembly.add(lidPivot);

  const lidGeom = createWingExtrudeGeometry(lidW, lidH, lidT, [0.1, 0.1, 0.04, 0.04], 0.01);
  const lidMesh = new THREE.Mesh(lidGeom, materials.frame);
  lidMesh.position.set(0, lidH / 2, 0);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  // Pixelbook-style two-tone glass inlay stripe on back of lid
  const lidBackInlayGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(lidW - 0.04, lidH * 0.28, [0.085, 0.085, 0.01, 0.01]),
    12
  );
  const lidBackInlay = new THREE.Mesh(lidBackInlayGeom, materials.back);
  lidBackInlay.rotation.y = Math.PI;
  lidBackInlay.position.set(0, lidH * 0.85, -lidT - 0.0015);
  lidPivot.add(lidBackInlay);

  const lidLightbar = createPixelLightbar(1.08, 0.042, 0.01, 0.012);
  lidLightbar.rotation.y = Math.PI;
  lidLightbar.position.set(0, lidH * 0.67, -lidT - 0.0025);
  lidPivot.add(lidLightbar);

  const displayBezelGeom = new THREE.ShapeGeometry(
    createCustomRoundedRectShape(lidW - 0.04, lidH - 0.04, [0.085, 0.085, 0.025, 0.025]),
    12
  );
  const displayBezel = new THREE.Mesh(displayBezelGeom, materials.bezel);
  displayBezel.position.set(0, lidH / 2, 0.0014);
  lidPivot.add(displayBezel);

  // Main 3:2 Screen Slot with Metallic Chamfer Lip
  const mainSlot = createCutoutScreenSlot({
    id: 'laptop-main',
    widthWorld: screenW,
    heightWorld: screenH,
    cssWidthPx: spec.screens.main.widthPx,
    cssHeightPx: spec.screens.main.heightPx,
    cssScale: scale,
    materials,
    cornerRadiusWorld: 0.025,
    trimLip: 0.012,
  });
  mainSlot.group.position.set(0, lidH / 2 - 0.015, 0.0032);
  lidPivot.add(mainSlot.group);

  const webcam = createPunchHoleCamera(0.022, materials);
  webcam.position.set(0, lidH - 0.068, 0.0045);
  lidPivot.add(webcam);

  let currentLidDeg = 112;

  function applyState(state = {}) {
    if (typeof state.lidAngle === 'number') {
      currentLidDeg = state.lidAngle;
    }
    const k = computeLaptopKinematics(currentLidDeg);
    lidPivot.rotation.x = k.lidPitchRad;
    mainSlot.forceHidden = !k.showScreen;
  }

  applyState({ lidAngle: 112 });

  return {
    root,
    screenSlots: [mainSlot],
    applyState,
    getState: () => ({ lidAngle: currentLidDeg }),
  };
}
