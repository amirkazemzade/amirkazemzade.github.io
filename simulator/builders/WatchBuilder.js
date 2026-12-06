/**
 * WatchBuilder.js
 * Builds a Wear OS circular smartwatch with:
 * - Brushed stainless-steel cylindrical case & chamfered bezel ring
 * - Etched 60-minute OLED chapter tick ring
 * - 16-tooth radial knurled Digital Crown rotating smoothly + side quick button
 * - Continuous curved extruded fluoroelastomer watch strap & metallic buckle keeper
 * - Circular screen cutout (`CircleGeometry`) paired with `clip-path: circle(50%)` CSS screen
 */

import * as THREE from 'three';
import { getDeviceSpec } from '../DeviceCatalog.js?v=13';
import {
  createCutoutScreenSlot,
  createRoundedBar,
  getWatchChapterTexture,
} from './GeometryUtils.js?v=13';

function buildStrapBand(width, caseRadius, dir, strapMat, metalMat) {
  const group = new THREE.Group();
  // Curve along Y outward, dipping toward -Z around the wrist
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, dir * (caseRadius + 0.04), -0.08),
    new THREE.Vector3(0, dir * (caseRadius + 0.36), -0.14),
    new THREE.Vector3(0, dir * (caseRadius + 0.72), -0.29),
    new THREE.Vector3(0, dir * (caseRadius + 1.02), -0.5),
  ]);

  const points = curve.getPoints(18);
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const segLen = a.distanceTo(b) * 1.15;
    const seg = createRoundedBar(width, segLen, 0.068, 0.02, strapMat);
    seg.position.copy(a).lerp(b, 0.5);
    const tangent = new THREE.Vector3().subVectors(b, a).normalize();
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    group.add(seg);
  }

  // Brushed metallic keeper loop on bottom strap
  if (dir < 0) {
    const keeper = createRoundedBar(width + 0.04, 0.11, 0.11, 0.025, metalMat);
    keeper.position.set(0, -(caseRadius + 0.54), -0.21);
    keeper.rotation.x = -0.35;
    group.add(keeper);
  }

  return group;
}

export function buildWatchDevice(materials) {
  const spec = getDeviceSpec('wear-watch');
  const scale = spec.cssScale;
  const cssSize = spec.screens.main.widthPx; // 320
  const screenDia = cssSize * scale; // 1.344
  const screenRadius = screenDia / 2; // 0.672

  const caseRadius = screenRadius + 0.1; // 0.772
  const caseDepth = 0.24;

  const root = new THREE.Group();
  root.name = 'device-wear-watch';

  const watchBody = new THREE.Group();
  root.add(watchBody);

  // Main cylindrical metallic case
  const caseCyl = new THREE.Mesh(
    new THREE.CylinderGeometry(caseRadius, caseRadius * 0.94, caseDepth, 64),
    materials.frame
  );
  caseCyl.rotation.x = Math.PI / 2;
  caseCyl.position.z = -caseDepth / 2;
  caseCyl.castShadow = true;
  caseCyl.receiveShadow = true;
  watchBody.add(caseCyl);

  // Dark glass bezel front rim + brushed inner chamfer ring
  const bezelTorus = new THREE.Mesh(
    new THREE.TorusGeometry(screenRadius + 0.036, 0.042, 20, 64),
    materials.bezel
  );
  bezelTorus.position.z = 0.002;

  const chamferRing = new THREE.Mesh(
    new THREE.TorusGeometry(screenRadius + 0.072, 0.012, 12, 64),
    materials.trimRim
  );
  chamferRing.position.z = 0.003;
  watchBody.add(bezelTorus, chamferRing);

  // 60-minute OLED Chapter Tick Ring
  const chapterPlane = new THREE.Mesh(
    new THREE.CircleGeometry(screenRadius + 0.015, 64),
    new THREE.MeshBasicMaterial({
      map: getWatchChapterTexture(),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  chapterPlane.position.z = 0.0052;
  watchBody.add(chapterPlane);

  // Rear sensor dome
  const rearCase = new THREE.Mesh(
    new THREE.CylinderGeometry(caseRadius * 0.72, caseRadius * 0.56, 0.06, 48),
    materials.back
  );
  rearCase.rotation.x = Math.PI / 2;
  rearCase.position.z = -caseDepth - 0.025;
  watchBody.add(rearCase);

  const sensorLed = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 24),
    materials.ledAccent
  );
  sensorLed.rotation.y = Math.PI;
  sensorLed.position.z = -caseDepth - 0.057;
  watchBody.add(sensorLed);

  // 16-Tooth Knurled Rotating Digital Crown at 2 o'clock
  const crownPivot = new THREE.Group();
  const crownAngle = Math.PI / 8;
  crownPivot.position.set(
    Math.cos(crownAngle) * (caseRadius + 0.055),
    Math.sin(crownAngle) * (caseRadius + 0.055),
    -caseDepth * 0.44
  );
  crownPivot.rotation.z = crownAngle;
  watchBody.add(crownPivot);

  const crownSpinGroup = new THREE.Group();
  crownPivot.add(crownSpinGroup);

  const crownCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.12, 24),
    materials.hinge
  );
  crownCore.rotation.z = Math.PI / 2;
  crownSpinGroup.add(crownCore);

  // Radial knurl ridges around the crown cylinder
  for (let k = 0; k < 16; k += 1) {
    const a = (k / 16) * Math.PI * 2;
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.014, 0.018),
      materials.trimRim
    );
    ridge.position.set(0, Math.cos(a) * 0.108, Math.sin(a) * 0.108);
    ridge.rotation.x = a;
    crownSpinGroup.add(ridge);
  }

  // Side quick button at 4 o'clock
  const actionBtn = createRoundedBar(0.06, 0.2, 0.08, 0.02, materials.hinge);
  actionBtn.position.set(caseRadius + 0.015, -0.34, -caseDepth * 0.46);
  actionBtn.rotation.z = -0.35;
  watchBody.add(actionBtn);

  // Continuous Curved Straps & Brushed Lugs
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x151d28,
    roughness: 0.78,
    metalness: 0.08,
  });

  [1, -1].forEach((dir) => {
    const lugLeft = createRoundedBar(0.085, 0.25, 0.1, 0.03, materials.frame);
    lugLeft.position.set(-0.34, dir * (caseRadius + 0.06), -caseDepth * 0.5);
    lugLeft.rotation.x = dir * 0.24;

    const lugRight = createRoundedBar(0.085, 0.25, 0.1, 0.03, materials.frame);
    lugRight.position.set(0.34, dir * (caseRadius + 0.06), -caseDepth * 0.5);
    lugRight.rotation.x = dir * 0.24;

    watchBody.add(lugLeft, lugRight);
    watchBody.add(buildStrapBand(0.56, caseRadius, dir, strapMat, materials.trimRim));
  });

  // Circular Display Slot
  const mainSlot = createCutoutScreenSlot({
    id: 'watch-main',
    widthWorld: screenDia,
    heightWorld: screenDia,
    cssWidthPx: cssSize,
    cssHeightPx: cssSize,
    cssScale: scale,
    materials,
    shape: 'circle',
  });
  mainSlot.group.position.z = 0.004;
  mainSlot.domEl.classList.add('sim-screen-surface--circle');
  watchBody.add(mainSlot.group);

  let crownTurns = 0;

  function applyState(state = {}) {
    if (typeof state.crownTurns === 'number') {
      crownTurns = state.crownTurns;
      crownSpinGroup.rotation.x = crownTurns * 0.65;
    }
  }

  return {
    root,
    screenSlots: [mainSlot],
    applyState,
    getState: () => ({ crownTurns }),
  };
}
