/**
 * GeometryUtils.js
 * Shared Three.js geometry, PBR material, procedural CanvasTexture generators,
 * hardware CAD micro-details, and CSS3D depth-occlusion helpers across all 7 devices.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import { FINISH_PRESETS } from '../DeviceCatalog.js?v=14';

let cachedKeyboardTex = null;
let cachedChapterTex = null;
let cachedBiasTex = null;
let cachedDuoCreaseTex = null;

/**
 * Build a consistent set of PBR materials for a device finish preset.
 * @param {string} finishId
 */
export function createFinishMaterials(finishId = 'obsidian') {
  const preset = FINISH_PRESETS[finishId] || FINISH_PRESETS.obsidian;

  const frame = new THREE.MeshStandardMaterial({
    color: preset.frameColor,
    metalness: preset.metalness,
    roughness: preset.roughness,
  });

  const hinge = new THREE.MeshStandardMaterial({
    color: preset.hingeColor,
    metalness: Math.min(0.95, preset.metalness + 0.06),
    roughness: Math.max(0.14, preset.roughness - 0.08),
  });

  const back = new THREE.MeshStandardMaterial({
    color: preset.backColor,
    metalness: 0.35,
    roughness: 0.42,
  });

  const bezel = new THREE.MeshStandardMaterial({
    color: preset.bezelColor,
    metalness: 0.16,
    roughness: 0.12,
  });

  const trimRim = new THREE.MeshStandardMaterial({
    color: preset.hingeColor,
    metalness: 0.92,
    roughness: 0.18,
  });

  const lensRing = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    metalness: 0.92,
    roughness: 0.18,
  });

  const lensGlass = new THREE.MeshPhysicalMaterial({
    color: 0x07111e,
    metalness: 0.1,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const glassOverlay = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.032,
    roughness: 0.06,
    metalness: 0.08,
    reflectivity: 0.9,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const ledAccent = new THREE.MeshStandardMaterial({
    color: preset.accentColor,
    emissive: preset.accentColor,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  return {
    preset,
    frame,
    hinge,
    back,
    bezel,
    trimRim,
    lensRing,
    lensGlass,
    glassOverlay,
    ledAccent,
  };
}

/**
 * Update existing material palette in place when switching finishes cleanly.
 */
export function applyFinishToMaterials(materials, finishId) {
  const preset = FINISH_PRESETS[finishId] || FINISH_PRESETS.obsidian;
  materials.preset = preset;
  materials.frame.color.setHex(preset.frameColor);
  materials.frame.metalness = preset.metalness;
  materials.frame.roughness = preset.roughness;
  materials.hinge.color.setHex(preset.hingeColor);
  materials.trimRim.color.setHex(preset.hingeColor);
  materials.back.color.setHex(preset.backColor);
  materials.bezel.color.setHex(preset.bezelColor);
  materials.ledAccent.color.setHex(preset.accentColor);
  materials.ledAccent.emissive.setHex(preset.accentColor);
}

/**
 * Create a rounded 2D THREE.Shape or Path supporting custom per-corner radii [tl, tr, br, bl].
 */
export function createCustomRoundedRectShape(width, height, radii = [0.1, 0.1, 0.1, 0.1], asPath = false) {
  const [tl, tr, br, bl] = radii;
  const hw = width / 2;
  const hh = height / 2;
  const shape = asPath ? new THREE.Path() : new THREE.Shape();

  shape.moveTo(-hw + bl, -hh);
  shape.lineTo(hw - br, -hh);
  if (br > 0) shape.quadraticCurveTo(hw, -hh, hw, -hh + br);
  shape.lineTo(hw, hh - tr);
  if (tr > 0) shape.quadraticCurveTo(hw, hh, hw - tr, hh);
  shape.lineTo(-hw + tl, hh);
  if (tl > 0) shape.quadraticCurveTo(-hw, hh, -hw, hh - tl);
  shape.lineTo(-hw, -hh + bl);
  if (bl > 0) shape.quadraticCurveTo(-hw, -hh, -hw + bl, -hh);

  return shape;
}

/**
 * Create a metallic inner chamfer trim lip around a display cutout.
 */
export function createChamferedTrimRing(width, height, cornerRadius, material, lip = 0.012) {
  const radii = Array.isArray(cornerRadius)
    ? cornerRadius
    : [cornerRadius, cornerRadius, cornerRadius, cornerRadius];

  const outerRadii = radii.map((r) => (r > 0 ? r + lip : 0));
  const outer = createCustomRoundedRectShape(width + lip * 2, height + lip * 2, outerRadii, false);
  const inner = createCustomRoundedRectShape(width, height, radii, true);
  outer.holes.push(inner);

  const geom = new THREE.ShapeGeometry(outer, 14);
  return new THREE.Mesh(geom, material);
}

/**
 * Create an extruded slab whose front face sits at z = 0 and back face sits at z = -thickness.
 */
export function createWingExtrudeGeometry(width, height, thickness, radii, bevel = 0.01) {
  const shape = createCustomRoundedRectShape(width, height, radii);
  const depth = Math.max(0.005, thickness - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geom.translate(0, 0, -(depth + bevel));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Create a shared USB-C port cavity + flanking speaker micro-grille cluster.
 */
export function createUsbCPortAndSpeakers(materials, withSpeakers = true) {
  const group = new THREE.Group();
  const portOuter = createRoundedBar(0.14, 0.032, 0.02, 0.012, materials.bezel);
  const portTongue = createRoundedBar(0.085, 0.01, 0.016, 0.004, materials.hinge);
  portTongue.position.z = 0.003;
  group.add(portOuter, portTongue);

  if (withSpeakers) {
    [-0.24, -0.19, -0.14, 0.14, 0.19, 0.24].forEach((sx) => {
      const hole = new THREE.Mesh(
        new THREE.CircleGeometry(0.011, 10),
        materials.bezel
      );
      hole.position.set(sx, 0, 0.011);
      group.add(hole);
    });
  }
  return group;
}

/**
 * Cached backlit QWERTY keyboard legend CanvasTexture aligned to a 5x14 chiclet grid.
 */
export function getKeyboardLegendTexture() {
  if (cachedKeyboardTex) return cachedKeyboardTex;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const rows = [
    ['ESC', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫'],
    ['TAB', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['🔍', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'ENTER', ''],
    ['⇧', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', '⇧', '▲', ''],
    ['CTRL', 'ALT', '', '', '', '', '—', '', '', '', 'ALT', '◀', '▼', '▶'],
  ];

  const cellW = canvas.width / 14;
  const cellH = canvas.height / 5;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  rows.forEach((row, r) => {
    row.forEach((label, c) => {
      if (!label) return;
      const cx = (c + 0.5) * cellW;
      const cy = (r + 0.5) * cellH;
      const isSpecial = label.length > 1;
      ctx.font = isSpecial
        ? '600 13px "JetBrains Mono", monospace'
        : '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = label === '🔍' ? 'rgba(61, 220, 132, 0.92)' : 'rgba(226, 232, 240, 0.85)';
      ctx.fillText(label, cx, cy);
    });
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedKeyboardTex = tex;
  return tex;
}

/**
 * Cached circular 60-minute watch bezel chapter ring texture.
 */
export function getWatchChapterTexture() {
  if (cachedChapterTex) return cachedChapterTex;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  ctx.translate(256, 256);
  for (let i = 0; i < 60; i += 1) {
    const angle = (i / 60) * Math.PI * 2;
    const isHour = i % 5 === 0;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -242);
    ctx.lineTo(0, isHour ? -224 : -233);
    ctx.strokeStyle = isHour ? 'rgba(61, 220, 132, 0.85)' : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = isHour ? 3.5 : 1.5;
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedChapterTex = tex;
  return tex;
}

/**
 * Cached radial Ambilight bias lighting glow texture for Android TV rear housing.
 */
export function getTvBiasTexture() {
  if (cachedBiasTex) return cachedBiasTex;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 126);
  grad.addColorStop(0, 'rgba(61, 220, 132, 0.52)');
  grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.24)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBiasTex = tex;
  return tex;
}

/**
 * Create a WebGL depth-occlusion cutout slot paired with a CSS3DObject screen.
 */
export function createCutoutScreenSlot({
  id,
  widthWorld,
  heightWorld,
  cssWidthPx,
  cssHeightPx,
  cssScale,
  materials,
  shape = 'rect',
  cornerRadiusWorld = 0.08,
  glassSheen = true,
  trimLip = 0,
}) {
  const group = new THREE.Group();
  group.name = `screen-slot-${id}`;

  const radii = Array.isArray(cornerRadiusWorld)
    ? cornerRadiusWorld
    : [cornerRadiusWorld, cornerRadiusWorld, cornerRadiusWorld, cornerRadiusWorld];

  const screenGeom =
    shape === 'circle'
      ? new THREE.CircleGeometry(widthWorld / 2, 64)
      : radii.some((r) => r > 0)
      ? new THREE.ShapeGeometry(
          createCustomRoundedRectShape(widthWorld, heightWorld, radii),
          14
        )
      : new THREE.PlaneGeometry(widthWorld, heightWorld);

  const cutoutMat = new THREE.MeshBasicMaterial({
    color: 0x000000,
    opacity: 0,
    blending: THREE.NoBlending,
    side: THREE.FrontSide,
  });

  const cutoutMesh = new THREE.Mesh(screenGeom, cutoutMat);
  cutoutMesh.name = `cutout-${id}`;
  group.add(cutoutMesh);

  let trimMesh = null;
  if (trimLip > 0 && shape === 'rect' && materials?.trimRim) {
    trimMesh = createChamferedTrimRing(widthWorld, heightWorld, radii, materials.trimRim, trimLip);
    trimMesh.position.z = -0.0005;
    group.add(trimMesh);
  }

  let sheenMesh = null;
  if (glassSheen && materials?.glassOverlay) {
    sheenMesh = new THREE.Mesh(screenGeom, materials.glassOverlay);
    sheenMesh.position.z = 0.0012;
    sheenMesh.renderOrder = 2;
    group.add(sheenMesh);
  }

  const domEl = document.createElement('div');
  domEl.className = 'sim-screen-surface';
  domEl.dataset.screenSlot = id;
  domEl.style.width = `${cssWidthPx}px`;
  domEl.style.height = `${cssHeightPx}px`;

  const cssObject = new CSS3DObject(domEl);
  cssObject.scale.set(cssScale, cssScale, cssScale);
  group.add(cssObject);

  return {
    id,
    group,
    cutoutMesh,
    sheenMesh,
    trimMesh,
    cssObject,
    domEl,
    cssWidthPx,
    cssHeightPx,
    cssScale,
    shape,
    forceHidden: false,
    keepWarm: false,
    updateDimensions(newWidthWorld, newHeightWorld, newCssW, newCssH, radius = cornerRadiusWorld) {
      domEl.style.width = `${newCssW}px`;
      domEl.style.height = `${newCssH}px`;
      const nextGeom =
        shape === 'circle'
          ? new THREE.CircleGeometry(newWidthWorld / 2, 64)
          : radius > 0
          ? new THREE.ShapeGeometry(
              createCustomRoundedRectShape(newWidthWorld, newHeightWorld, [radius, radius, radius, radius]),
              14
            )
          : new THREE.PlaneGeometry(newWidthWorld, newHeightWorld);
      cutoutMesh.geometry.dispose();
      cutoutMesh.geometry = nextGeom;
      if (sheenMesh) {
        sheenMesh.geometry = nextGeom;
      }
    },
  };
}

/**
 * Create a realistic camera lens module (metallic ring + sapphire optic + iris highlight).
 */
export function createCameraLens(radius, depth, materials) {
  const group = new THREE.Group();

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.04, depth, 28),
    materials.lensRing
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, depth * 0.35, 24),
    materials.lensGlass
  );
  glass.rotation.x = Math.PI / 2;
  glass.position.z = depth * 0.42;
  group.add(glass);

  const optic = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.34, 18),
    new THREE.MeshBasicMaterial({ color: 0x163a5f })
  );
  optic.position.z = depth * 0.61;
  group.add(optic);

  return group;
}

/**
 * Create a subtle front punch-hole camera dot that sits just in front of the WebGL cutout.
 */
export function createPunchHoleCamera(radius = 0.032, materials) {
  const group = new THREE.Group();
  const bezel = new THREE.Mesh(new THREE.CircleGeometry(radius, 24), materials.bezel);
  const collar = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.48, radius * 0.68, 24),
    new THREE.MeshStandardMaterial({ color: 0x222c38, roughness: 0.45, metalness: 0.6 })
  );
  collar.position.z = 0.0003;
  const optic = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.48, 18),
    new THREE.MeshStandardMaterial({ color: 0x0a1728, roughness: 0.22, metalness: 0.2 })
  );
  optic.position.z = 0.0006;
  group.add(bezel, collar, optic);
  return group;
}

/**
 * Convenience wrapper around RoundedBoxGeometry for crisp aluminum bars/buttons.
 */
export function createRoundedBar(w, h, d, radius, material) {
  const geom = new RoundedBoxGeometry(w, h, d, 3, radius);
  return new THREE.Mesh(geom, material);
}

/**
 * Cached feathered specular highlight texture for iPhone Duo fold refraction strips.
 */
function getDuoCreaseTexture(axis = 'horizontal') {
  if (!cachedDuoCreaseTex) cachedDuoCreaseTex = {};
  if (cachedDuoCreaseTex[axis]) return cachedDuoCreaseTex[axis];

  const canvas = document.createElement('canvas');
  canvas.width = axis === 'horizontal' ? 128 : 32;
  canvas.height = axis === 'horizontal' ? 32 : 128;
  const ctx = canvas.getContext('2d');
  const grad =
    axis === 'horizontal'
      ? ctx.createLinearGradient(0, 0, canvas.width, 0)
      : ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.32, 'rgba(186, 230, 253, 0.25)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.68, 'rgba(167, 243, 208, 0.25)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedDuoCreaseTex[axis] = tex;
  return tex;
}

/**
 * Translucent optical refraction strip riding across a foldable OLED bend line.
 */
export function createCreaseSpecularStrip(width, height, axis = 'horizontal') {
  const mat = new THREE.MeshBasicMaterial({
    map: getDuoCreaseTexture(axis),
    transparent: true,
    opacity: 0.04,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Triggers a clean UI shrink/resize morph animation inside foldable CSS3D slots
 * whenever transitioning between split Flex panes and the unified 180° canvas.
 */
export function triggerFoldMorph(slots, morphName, durationMs = 820) {
  slots.forEach((slot) => {
    const el = slot?.domEl;
    if (!el) return;
    if (el._morphTimer) {
      clearTimeout(el._morphTimer);
      el._morphTimer = null;
    }
    el.removeAttribute('data-morph');
    void el.offsetWidth;
    el.dataset.morph = morphName;
    el._morphTimer = setTimeout(() => {
      if (el.dataset.morph === morphName) {
        el.removeAttribute('data-morph');
      }
      el._morphTimer = null;
    }, durationMs);
  });
}

/**
 * Applies hinge-velocity + angle-synced iPhone Duo frosted blur, continuous live
 * fold growth factor (--fold-flex), hinge-anchored scale, and luminous specular
 * glass sheen across foldable screen slots (Z Fold / Z Flip only) with zero black dimming.
 */
export function applyFoldDuoVisuals({
  axis = 'horizontal',
  foldDeg = 180,
  velocity = 0,
  splitSlots = [],
  unifiedSlot = null,
  coverSlot = null,
  creaseSpecularMesh = null,
}) {
  const clamped = Math.max(0, Math.min(180, foldDeg));
  const vel = Math.max(0, Math.min(1, velocity));
  const bendNorm = Math.sin((1 - clamped / 180) * Math.PI);
  const flexBlend = smoothstep(95, 175, clamped);
  const seamShadow = 1 - smoothstep(152, 178.5, clamped);
  const steepClose = 1 - smoothstep(14, 52, clamped);

  // Subtle readable optical focus pull (~2.3px peak rendered blur, ~800ms tail) so card morphs remain clear
  const innerBlurPx = Math.min(4.8, vel * 4.2 + steepClose * 2.2);
  const sweepPct = (1 - clamped / 180) * 140 - 20;
  const innerGlintOp = Math.min(0.78, bendNorm * 0.14 + vel * 0.62);
  const innerScale = Math.max(0.975, 1 - vel * 0.016);

  const applyVars = (slot, role, { blurPx, glintOp, sweep, scale, flex, seam }) => {
    if (!slot?.domEl) return;
    slot.domEl.dataset.duoFold = `${axis}:${role}`;
    slot.domEl.style.setProperty('--duo-blur', `${blurPx.toFixed(2)}px`);
    slot.domEl.style.setProperty('--duo-glint-op', glintOp.toFixed(3));
    slot.domEl.style.setProperty('--duo-sweep', `${sweep.toFixed(1)}%`);
    slot.domEl.style.setProperty('--duo-scale', scale.toFixed(4));
    slot.domEl.style.setProperty('--fold-flex', flex.toFixed(4));
    slot.domEl.style.setProperty('--seam-shadow', seam.toFixed(3));
  };

  splitSlots.forEach((slot, idx) => {
    const role = axis === 'horizontal' ? (idx === 0 ? 'left' : 'right') : idx === 0 ? 'top' : 'bottom';
    applyVars(slot, role, {
      blurPx: innerBlurPx,
      glintOp: innerGlintOp,
      sweep: sweepPct,
      scale: innerScale,
      flex: flexBlend,
      seam: seamShadow,
    });
  });

  if (unifiedSlot) {
    const settleFrost = (1 - smoothstep(177, 180, clamped)) * 1.2;
    applyVars(unifiedSlot, 'unified', {
      blurPx: Math.min(4.8, vel * 4.2 + settleFrost),
      glintOp: Math.min(0.72, vel * 0.58),
      sweep: sweepPct,
      scale: 1 - vel * 0.012,
      flex: 1,
      seam: 0,
    });
  }

  if (coverSlot) {
    const coverWakeFrost = smoothstep(8, 48, clamped);
    applyVars(coverSlot, 'cover', {
      blurPx: Math.min(4.8, coverWakeFrost * 3.0 + vel * 3.2),
      glintOp: Math.min(0.7, smoothstep(4, 20, clamped) * 0.22 + vel * 0.48),
      sweep: (1 - coverWakeFrost) * 120 - 10,
      scale: 1 - vel * 0.012,
      flex: 0,
      seam: 0,
    });
  }

  if (creaseSpecularMesh?.material) {
    creaseSpecularMesh.visible = clamped >= 14 && clamped < 177;
    creaseSpecularMesh.material.opacity = Math.min(0.42, bendNorm * 0.1 + vel * 0.36);
  }
}
