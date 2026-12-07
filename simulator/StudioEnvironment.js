/**
 * StudioEnvironment.js
 * Builds a high-contrast procedural Softbox Lightbox PMREM environment plus
 * selectable grounded 3D stage props (reflective pedestal, architectural desk,
 * gallery rear wall, light cyclorama) and dynamic radial contact shadows.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STAGE_SCENES, getRestingFloorY } from './DeviceCatalog.js?v=14';

function createSoftboxTexture(innerColor, outerColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.65, outerColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.42, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.08)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createPedestalRingTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 40, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(0.68, 'rgba(61, 220, 132, 0.09)');
  grad.addColorStop(0.86, 'rgba(56, 189, 248, 0.05)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createSlateGrainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#151c24';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i += 1) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const alpha = (i % 5) * 0.014;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.4})`;
    ctx.fillRect(x, y, 2, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDeskLightbarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, 'rgba(30, 41, 59, 0.2)');
  grad.addColorStop(0.16, 'rgba(56, 189, 248, 0.42)');
  grad.addColorStop(0.38, 'rgba(66, 133, 244, 0.72)');
  grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.85)');
  grad.addColorStop(0.62, 'rgba(61, 220, 132, 0.72)');
  grad.addColorStop(0.84, 'rgba(56, 189, 248, 0.42)');
  grad.addColorStop(1.0, 'rgba(30, 41, 59, 0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 16);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a high-contrast softbox cubemap environment for razor-sharp
 * metallic chamfer and camera bezel reflections.
 */
export function buildSoftboxEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x060a0f);

  const addPanel = (w, h, color, intensity, pos, lookTarget) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookTarget);
    envScene.add(mesh);
  };

  // Overhead warm-white main softbox for glossy screen & top rail sweep
  addPanel(14, 9, 0xfff8f0, 2.8, [0, 9, 2], [0, 0, 0]);
  // Left emerald-cyan grazing rim strip for sharp edge highlights
  addPanel(4, 14, 0x5eead4, 2.4, [-9, 1, 1], [0, 0, 0]);
  // Right cool sky fill card
  addPanel(6, 12, 0xdbeafe, 1.85, [9, 2, 3], [0, 0, 0]);
  // Front low subtle bounce strip
  addPanel(12, 3, 0x94a3b8, 0.9, [0, -4, 9], [0, 0, 0]);
  // Rear rim accent strip for camera islands & laptop lids
  addPanel(10, 5, 0x38bdf8, 1.4, [0, 4, -9], [0, 0, 0]);

  const target = pmrem.fromScene(envScene, 0.03);
  pmrem.dispose();
  return target;
}

export class StudioEnvironment {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = 'studio-environment';
    this.scene.add(this.root);

    this.sceneId = 'keynote-dark';
    this._buildLights();
    this._buildStageProps();
  }

  _buildLights() {
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.52);
    this.keyLight = new THREE.DirectionalLight(0xfffaf2, 1.65);
    this.keyLight.position.set(4.5, 6.5, 6.2);

    this.rimLight = new THREE.DirectionalLight(0x3ddc84, 0.95);
    this.rimLight.position.set(-5.5, 3.2, -3.5);

    this.fillLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    this.fillLight.position.set(4.8, -2.5, -2.8);

    this.scene.add(this.ambientLight, this.keyLight, this.rimLight, this.fillLight);
  }

  _buildStageProps() {
    // 1. Reflective Stage Pedestal Disc
    this.pedestalGroup = new THREE.Group();
    const pedTex = createPedestalRingTexture();
    this.pedestalMesh = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 64),
      new THREE.MeshStandardMaterial({
        map: pedTex,
        transparent: true,
        opacity: 0.75,
        roughness: 0.24,
        metalness: 0.65,
        depthWrite: false,
      })
    );
    this.pedestalMesh.rotation.x = -Math.PI / 2;

    this.pedestalRim = new THREE.Mesh(
      new THREE.RingGeometry(4.25, 4.3, 64),
      new THREE.MeshBasicMaterial({
        color: 0x3ddc84,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.pedestalRim.rotation.x = -Math.PI / 2;
    this.pedestalRim.position.y = 0.002;
    this.pedestalGroup.add(this.pedestalMesh, this.pedestalRim);
    this.root.add(this.pedestalGroup);

    // 2. Architectural Desk Surface (generously sized to center Google Book & Tablet)
    this.deskGroup = new THREE.Group();
    const slateTex = createSlateGrainTexture();
    this.deskSlab = new THREE.Mesh(
      new RoundedBoxGeometry(10.4, 0.16, 6.0, 4, 0.045),
      new THREE.MeshStandardMaterial({
        map: slateTex,
        color: 0x222b36,
        roughness: 0.58,
        metalness: 0.25,
      })
    );
    this.deskSlab.position.y = -0.082;
    const trimRail = new THREE.Mesh(
      new RoundedBoxGeometry(9.8, 0.024, 0.028, 2, 0.008),
      new THREE.MeshStandardMaterial({
        color: 0x161d26,
        roughness: 0.35,
        metalness: 0.75,
      })
    );
    trimRail.position.set(0, -0.024, 2.988);
    const deskGlowTex = createDeskLightbarTexture();
    this.deskFrontTrim = new THREE.Mesh(
      new RoundedBoxGeometry(9.5, 0.011, 0.014, 2, 0.004),
      new THREE.MeshStandardMaterial({
        map: deskGlowTex,
        emissiveMap: deskGlowTex,
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    this.deskFrontTrim.position.set(0, -0.024, 2.998);
    this.deskGroup.add(this.deskSlab, trimRail, this.deskFrontTrim);
    this.deskGroup.visible = false;
    this.root.add(this.deskGroup);

    // 3. Architectural Gallery Wall
    this.wallGroup = new THREE.Group();
    this.wallMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 8.8),
      new THREE.MeshStandardMaterial({
        map: slateTex,
        color: 0x141b23,
        roughness: 0.85,
        metalness: 0.08,
      })
    );
    this.wallMesh.position.set(0, 1.4, -0.78);
    this.wallGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 4.4),
      new THREE.MeshBasicMaterial({
        map: createSoftboxTexture('rgba(61,220,132,0.34)', 'rgba(56,189,248,0.12)'),
        transparent: true,
        depthWrite: false,
      })
    );
    this.wallGlow.position.set(0, 0.2, -0.76);
    this.wallGroup.add(this.wallMesh, this.wallGlow);
    this.wallGroup.visible = false;
    this.root.add(this.wallGroup);

    // 4. Dynamic Contact Shadow Decal
    this.shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.root.add(this.shadowMesh);
  }

  setScene(sceneId) {
    const cfg = STAGE_SCENES[sceneId] || STAGE_SCENES['keynote-dark'];
    this.sceneId = cfg.id;

    this.pedestalGroup.visible = cfg.showPedestal;
    this.deskGroup.visible = cfg.showDesk;
    this.wallGroup.visible = cfg.showWall;

    if (cfg.isLight) {
      this.ambientLight.intensity = 0.82;
      this.keyLight.intensity = 1.45;
      this.rimLight.color.setHex(0x64748b);
      this.rimLight.intensity = 0.55;
      this.pedestalRim.material.color.setHex(0x475569);
      this.pedestalMesh.material.opacity = 0.35;
      this.shadowMesh.material.opacity = 0.45;
    } else {
      this.ambientLight.intensity = 0.52;
      this.keyLight.intensity = 1.65;
      this.rimLight.color.setHex(cfg.id === 'architectural-desk' ? 0xfbbf24 : 0x3ddc84);
      this.rimLight.intensity = cfg.id === 'architectural-desk' ? 0.72 : 0.95;
      this.pedestalRim.material.color.setHex(0x3ddc84);
      this.pedestalMesh.material.opacity = 0.75;
      this.shadowMesh.material.opacity = 0.88;
    }
  }

  updateGrounding(deviceId, state) {
    const g = getRestingFloorY(deviceId, state);
    this.pedestalGroup.position.y = g.floorY;
    this.deskGroup.position.y = g.floorY;

    this.shadowMesh.position.set(0, g.floorY + 0.004, g.wallMode ? -0.35 : 0);
    this.shadowMesh.scale.set(g.shadowScaleX, g.shadowScaleZ, 1);

    // Subtle wall-cast bias glow tracks TV stand/wall elevation
    this.wallGlow.visible = deviceId === 'android-tv' || this.sceneId === 'gallery-wall';
    this.wallGlow.material.opacity = deviceId === 'android-tv' ? 0.85 : 0.45;
  }
}
