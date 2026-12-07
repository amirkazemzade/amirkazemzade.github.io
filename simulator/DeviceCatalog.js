/**
 * DeviceCatalog.js
 * Central specification registry, physical world dimensions, finish palettes,
 * multi-scene environments, keynote choreography shots, and pure kinematic solvers
 * for all 7 simulated devices.
 */

export const CSS_SCALE = 0.004;

export const FINISH_PRESETS = {
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Titanium',
    swatch: '#334155',
    frameColor: 0x313c4d,
    hingeColor: 0x526176,
    backColor: 0x18212d,
    bezelColor: 0x05070a,
    accentColor: 0x3ddc84,
    metalness: 0.84,
    roughness: 0.24,
  },
  silver: {
    id: 'silver',
    label: 'Natural Aluminum',
    swatch: '#cbd5e1',
    frameColor: 0xd1dae6,
    hingeColor: 0xe6edf5,
    backColor: 0x9aa8ba,
    bezelColor: 0x070a0f,
    accentColor: 0x38bdf8,
    metalness: 0.88,
    roughness: 0.2,
  },
  emerald: {
    id: 'emerald',
    label: 'Android Emerald',
    swatch: '#10b981',
    frameColor: 0x184234,
    hingeColor: 0x266550,
    backColor: 0x0f2b21,
    bezelColor: 0x040907,
    accentColor: 0x3ddc84,
    metalness: 0.8,
    roughness: 0.26,
  },
};

export const STAGE_SCENES = {
  'keynote-dark': {
    id: 'keynote-dark',
    label: 'Keynote Dark',
    cssClass: 'sim-scene--keynote-dark',
    isLight: false,
    showPedestal: true,
    showDesk: false,
    showWall: false,
  },
  'architectural-desk': {
    id: 'architectural-desk',
    label: 'Desk Studio',
    cssClass: 'sim-scene--architectural-desk',
    isLight: false,
    showPedestal: false,
    showDesk: true,
    showWall: false,
  },
  'gallery-wall': {
    id: 'gallery-wall',
    label: 'Gallery Wall',
    cssClass: 'sim-scene--gallery-wall',
    isLight: false,
    showPedestal: true,
    showDesk: false,
    showWall: true,
  },
  'light-cyclorama': {
    id: 'light-cyclorama',
    label: 'Light Cyclorama',
    cssClass: 'sim-scene--light-cyclorama',
    isLight: true,
    showPedestal: true,
    showDesk: false,
    showWall: false,
  },
};

// Backwards-compatible alias
export const STAGE_BACKDROPS = STAGE_SCENES;

export const DEVICES = [
  {
    id: 'z-fold-8',
    name: 'Z Fold 8',
    shortName: 'Z Fold 8',
    category: 'foldable',
    tagline: 'Book Foldable · Cover + Flex + 8" Inner Display',
    defaultApp: 'asset-management',
    defaultScene: 'keynote-dark',
    cssScale: 0.004,
    screens: {
      cover: { widthPx: 340, heightPx: 640 },
      inner: { widthPx: 720, heightPx: 640 },
    },
    defaults: {
      foldAngle: 180,
    },
    cameraPresets: {
      hero: { position: [1.05, 0.3, 6.7], target: [0, -0.06, 0] },
      front: { position: [0, 0, 6.75], target: [0, -0.05, 0] },
      side: { position: [4.8, 0.35, 3.7], target: [0, 0, 0] },
      rear: { position: [-0.9, 0.25, -6.7], target: [0, 0, 0] },
    },
    choreography: [
      {
        id: 'unfold-reveal',
        label: 'Unfold Reveal',
        steps: [
          { durationMs: 0, state: { foldAngle: 0 }, camera: 'front' },
          { durationMs: 750, state: { foldAngle: 0 }, camera: 'front' },
          { durationMs: 1200, state: { foldAngle: 115 }, camera: 'hero' },
          { durationMs: 1100, state: { foldAngle: 180 }, camera: 'hero' },
        ],
      },
      {
        id: 'flex-inspect',
        label: 'Tabletop Flex',
        steps: [
          { durationMs: 0, state: { foldAngle: 180 }, camera: 'hero' },
          { durationMs: 900, state: { foldAngle: 115 }, camera: 'side' },
        ],
      },
    ],
  },
  {
    id: 'google-book',
    name: 'Google Book Laptop',
    shortName: 'Google Book',
    category: 'laptop',
    tagline: 'ChromeOS Laptop · Draggable / Maximizable Window Manager',
    defaultApp: 'signage-kmp',
    defaultScene: 'architectural-desk',
    cssScale: 0.0033,
    screens: {
      main: { widthPx: 1280, heightPx: 840 },
    },
    defaults: {
      lidAngle: 112,
      windowState: 'windowed',
    },
    cameraPresets: {
      hero: { position: [2.15, 2.05, 8.2], target: [0, -0.38, -0.05] },
      front: { position: [0, 1.25, 8.25], target: [0, -0.32, -0.05] },
      side: { position: [6.8, 1.3, 1.3], target: [0, -0.25, -0.1] },
      rear: { position: [-1.1, 1.45, -8.3], target: [0, -0.15, -0.45] },
    },
    choreography: [
      {
        id: 'workspace-reveal',
        label: 'Workspace Reveal',
        steps: [
          { durationMs: 0, state: { lidAngle: 18 }, windowState: 'minimized', camera: 'side' },
          { durationMs: 950, state: { lidAngle: 112 }, windowState: 'windowed', camera: 'hero' },
          { durationMs: 1100, state: { lidAngle: 112 }, windowState: 'maximized', camera: 'front' },
        ],
      },
    ],
  },
  {
    id: 'pixel-phone',
    name: 'Pixel Flagship Phone',
    shortName: 'Pixel Phone',
    category: 'phone',
    tagline: 'Android Flagship · Portrait & Landscape Rotation',
    defaultApp: 'edge-ai-vision',
    defaultScene: 'keynote-dark',
    cssScale: 0.004,
    screens: {
      main: { widthPx: 390, heightPx: 844 },
    },
    defaults: {
      orientation: 'portrait',
    },
    cameraPresets: {
      hero: { position: [1.25, 0.3, 6.75], target: [0, -0.05, 0] },
      front: { position: [0, 0, 6.8], target: [0, -0.05, 0] },
      side: { position: [4.8, 0.25, 3.5], target: [0, 0, 0] },
      rear: { position: [-0.9, 0.2, -6.7], target: [0, 0, 0] },
    },
    choreography: [
      {
        id: 'orientation-spin',
        label: 'Portrait → Landscape',
        steps: [
          { durationMs: 0, state: { orientation: 'portrait' }, camera: 'hero' },
          { durationMs: 950, state: { orientation: 'landscape' }, camera: 'front' },
        ],
      },
    ],
  },
  {
    id: 'android-tablet',
    name: 'Android Tablet',
    shortName: 'Tablet',
    category: 'tablet',
    tagline: 'Adaptive Large-Screen · 2-Pane Split Layout',
    defaultApp: 'asset-management',
    defaultScene: 'architectural-desk',
    cssScale: 0.004,
    screens: {
      main: { widthPx: 960, heightPx: 620 },
    },
    defaults: {
      orientation: 'landscape',
    },
    cameraPresets: {
      hero: { position: [1.2, 0.35, 6.25], target: [0, -0.05, 0] },
      front: { position: [0, 0, 6.3], target: [0, 0, 0] },
      side: { position: [5.0, 0.25, 3.2], target: [0, 0, 0] },
      rear: { position: [-1.0, 0.25, -6.2], target: [0, 0, 0] },
    },
    choreography: [
      {
        id: 'tablet-flip',
        label: 'Landscape → Portrait',
        steps: [
          { durationMs: 0, state: { orientation: 'landscape' }, camera: 'hero' },
          { durationMs: 950, state: { orientation: 'portrait' }, camera: 'hero' },
        ],
      },
    ],
  },
  {
    id: 'android-tv',
    name: 'Android TV / Kiosk',
    shortName: 'Android TV',
    category: 'tv',
    tagline: '16:9 Media & Kiosk Display · Stand or Wall Mount',
    defaultApp: 'signage-kmp',
    defaultScene: 'gallery-wall',
    cssScale: 0.0036,
    screens: {
      main: { widthPx: 1280, heightPx: 720 },
    },
    defaults: {
      mountMode: 'stand',
    },
    cameraPresets: {
      hero: { position: [1.3, 0.45, 6.95], target: [0, -0.1, 0] },
      front: { position: [0, 0.05, 7.05], target: [0, -0.05, 0] },
      side: { position: [5.6, 0.3, 3.6], target: [0, 0, 0] },
      rear: { position: [-1.0, 0.25, -6.8], target: [0, 0, 0] },
    },
    choreography: [
      {
        id: 'wall-mount-reveal',
        label: 'Stand → Wall Mount',
        steps: [
          { durationMs: 0, state: { mountMode: 'stand' }, camera: 'hero' },
          { durationMs: 1000, state: { mountMode: 'wall' }, camera: 'front' },
        ],
      },
    ],
  },
  {
    id: 'z-flip',
    name: 'Z Flip Clamshell',
    shortName: 'Z Flip',
    category: 'flip',
    tagline: 'Vertical Clamshell · FlexWindow Cover + FlexCam',
    defaultApp: 'agri-logistics',
    defaultScene: 'keynote-dark',
    cssScale: 0.004,
    screens: {
      cover: { widthPx: 340, heightPx: 300 },
      inner: { widthPx: 380, heightPx: 760 },
    },
    defaults: {
      foldAngle: 180,
    },
    cameraPresets: {
      hero: { position: [1.15, 0.32, 5.7], target: [0, 0, 0] },
      front: { position: [0, 0, 5.8], target: [0, 0, 0] },
      side: { position: [4.6, 0.2, 2.8], target: [0, 0, 0] },
      rear: { position: [-0.9, 0.2, -5.7], target: [0, 0, 0] },
    },
    choreography: [
      {
        id: 'flexcam-reveal',
        label: 'Pocket → FlexCam',
        steps: [
          { durationMs: 0, state: { foldAngle: 0 }, camera: 'front' },
          { durationMs: 900, state: { foldAngle: 95 }, camera: 'hero' },
          { durationMs: 1100, state: { foldAngle: 180 }, camera: 'hero' },
        ],
      },
    ],
  },
  {
    id: 'wear-watch',
    name: 'Wear OS Smartwatch',
    shortName: 'Wear Watch',
    category: 'watch',
    tagline: 'Circular OLED Bezel · Knurled Crown & Strap',
    defaultApp: 'edge-ai-vision',
    defaultScene: 'keynote-dark',
    cssScale: 0.0042,
    screens: {
      main: { widthPx: 320, heightPx: 320 },
    },
    defaults: {
      crownTurns: 0,
    },
    cameraPresets: {
      hero: { position: [1.05, 0.45, 5.55], target: [0, -0.04, 0] },
      front: { position: [0, 0, 5.65], target: [0, -0.04, 0] },
      side: { position: [4.1, 0.28, 2.5], target: [0, 0, 0] },
      rear: { position: [-0.85, 0.22, -5.5], target: [0, 0, 0] },
    },
    choreography: [
      {
        id: 'crown-sweep',
        label: 'Crown & Case Sweep',
        steps: [
          { durationMs: 0, state: { crownTurns: 0 }, camera: 'side' },
          { durationMs: 1000, state: { crownTurns: 8 }, camera: 'hero' },
        ],
      },
    ],
  },
];

export function getDeviceSpec(deviceId) {
  return DEVICES.find((d) => d.id === deviceId) || DEVICES[0];
}

/**
 * Pure kinematic solver for Z Fold 8 book hinge.
 */
export function computeZFoldKinematics(foldDeg, thickness = 0.072, innerMicroGap = 0.01) {
  const clamped = Math.max(0, Math.min(180, foldDeg));
  const halfAngleRad = ((180 - clamped) * Math.PI) / 360;
  const halfT = thickness / 2;
  // Nonlinear teardrop hinge curve keeps inner OLED halves seamless during 95°-180° flex while still separating cleanly at 0° closed
  const pivotOffsetX = (halfT + innerMicroGap) * Math.pow(Math.sin(halfAngleRad), 2.8);
  const rootYawRad = halfAngleRad * 0.96;

  return {
    foldDeg: clamped,
    halfAngleRad,
    leftPivotX: -pivotOffsetX || 0,
    rightPivotX: pivotOffsetX || 0,
    leftYawRad: halfAngleRad,
    rightYawRad: -halfAngleRad || 0,
    rootYawRad,
    showCover: clamped < 48,
    showUnifiedInner: clamped >= 179.9,
    showSplitInner: clamped >= 14 && clamped < 179.9,
  };
}

/**
 * Pure kinematic solver for Z Flip vertical clamshell hinge.
 */
export function computeZFlipKinematics(foldDeg, thickness = 0.07, innerMicroGap = 0.01) {
  const clamped = Math.max(0, Math.min(180, foldDeg));
  const halfAngleRad = ((180 - clamped) * Math.PI) / 360;
  const halfT = thickness / 2;
  const pivotOffsetY = (halfT + innerMicroGap) * Math.pow(Math.sin(halfAngleRad), 2.8);
  const rootPitchRad = halfAngleRad * 0.96;

  return {
    foldDeg: clamped,
    halfAngleRad,
    topPivotY: pivotOffsetY || 0,
    bottomPivotY: -pivotOffsetY || 0,
    topPitchRad: halfAngleRad,
    bottomPitchRad: -halfAngleRad || 0,
    rootPitchRad,
    showCover: clamped < 52,
    showUnifiedInner: clamped >= 179.9,
    showSplitInner: clamped >= 14 && clamped < 179.9,
  };
}

/**
 * Pure kinematic solver for Google Book laptop lid.
 */
export function computeLaptopKinematics(lidDeg) {
  const clamped = Math.max(0, Math.min(135, lidDeg));
  const lidPitchRad = ((90 - clamped) * Math.PI) / 180;
  return {
    lidDeg: clamped,
    lidPitchRad,
    showScreen: clamped >= 18,
  };
}

/**
 * Pure ground-contact elevation solver for StudioEnvironment pedestal/desk placement.
 * Returns { floorY, shadowScaleX, shadowScaleZ, wallMode }.
 */
export function getRestingFloorY(deviceId, state = {}) {
  switch (deviceId) {
    case 'z-fold-8': {
      const fold = state.foldAngle ?? 180;
      const openFactor = fold / 180;
      return {
        floorY: -1.46,
        shadowScaleX: 1.5 + openFactor * 1.4,
        shadowScaleZ: 1.2 + (1 - openFactor) * 0.9,
        wallMode: false,
      };
    }
    case 'google-book':
      return {
        floorY: -1.46,
        shadowScaleX: 5.0,
        shadowScaleZ: 3.6,
        wallMode: false,
      };
    case 'pixel-phone': {
      const isLandscape = state.orientation === 'landscape' || (state.orientationProgress ?? 0) >= 0.5;
      return {
        floorY: isLandscape ? -0.94 : -1.86,
        shadowScaleX: isLandscape ? 3.5 : 1.75,
        shadowScaleZ: 0.85,
        wallMode: false,
      };
    }
    case 'android-tablet': {
      const isPortrait = state.orientation === 'portrait' || (state.orientationProgress ?? 0) >= 0.5;
      return {
        floorY: isPortrait ? -2.12 : -1.45,
        shadowScaleX: isPortrait ? 2.7 : 4.1,
        shadowScaleZ: 0.95,
        wallMode: false,
      };
    }
    case 'android-tv': {
      const wallMode = state.mountMode === 'wall';
      return {
        floorY: wallMode ? -1.65 : -1.59,
        shadowScaleX: 4.8,
        shadowScaleZ: wallMode ? 0.6 : 1.35,
        wallMode,
      };
    }
    case 'z-flip': {
      const fold = state.foldAngle ?? 180;
      const closedRatio = Math.sin(((180 - Math.max(0, Math.min(180, fold))) * Math.PI) / 360);
      return {
        floorY: -1.68 + closedRatio * 0.72,
        shadowScaleX: 1.8,
        shadowScaleZ: 0.8 + closedRatio * 1.25,
        wallMode: false,
      };
    }
    case 'wear-watch':
      return {
        floorY: -1.78,
        shadowScaleX: 1.35,
        shadowScaleZ: 1.05,
        wallMode: false,
      };
    default:
      return { floorY: -1.6, shadowScaleX: 2.4, shadowScaleZ: 1.2, wallMode: false };
  }
}

/**
 * Computes aspect-aware vertical FOV so wide 3D form factors (TV, Laptop, Tablet,
 * unfolded Z Fold 8) fit comfortably inside portrait and square mobile viewports.
 */
export function computeResponsiveFov(aspect, baseFov = 38, refAspect = 1.15) {
  if (!Number.isFinite(aspect) || aspect <= 0 || aspect >= refAspect) {
    return baseFov;
  }
  const safeAspect = Math.max(0.55, aspect);
  const halfBaseRad = (baseFov * Math.PI) / 360;
  const targetTanHoriz = Math.tan(halfBaseRad) * refAspect;
  const vertRad = 2 * Math.atan(targetTanHoriz / safeAspect);
  const vertDeg = (vertRad * 180) / Math.PI;
  return Math.min(66, Math.max(baseFov, Number(vertDeg.toFixed(2))));
}
