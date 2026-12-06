#!/usr/bin/env node
/**
 * export-single-html.mjs
 * Packages the full portfolio + Hybrid Three.js Multi-Device Simulator into a single
 * self-contained HTML file (dist/index.html) that runs directly via file:// with zero server or network dependencies.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const VENDOR_DIR = '/tmp/three-vendor';
const BUN_BIN = fs.existsSync('/home/amir/.bun/bin/bun') ? '/home/amir/.bun/bin/bun' : 'bun';

function copyTreeStrippingVersionQuery(srcDir, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyTreeStrippingVersionQuery(srcPath, destPath);
    } else if (entry.name.endsWith('.js')) {
      const cleaned = fs
        .readFileSync(srcPath, 'utf8')
        .replace(/(from\s+['"][^'"]+\.js)\?v=\d+(['"])/g, '$1$2')
        .replace(/(import\(['"][^'"]+\.js)\?v=\d+(['"]\))/g, '$1$2');
      fs.writeFileSync(destPath, cleaned, 'utf8');
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function escapeInlineTag(content, tagName) {
  const re = new RegExp(`</${tagName}`, 'gi');
  return content.replace(re, `<\\/${tagName}`);
}

function ensureThreeVendor() {
  const nm = path.join(VENDOR_DIR, 'node_modules', 'three');
  if (fs.existsSync(nm)) return;
  fs.mkdirSync(VENDOR_DIR, { recursive: true });
  execFileSync(BUN_BIN, ['add', '--cwd', VENDOR_DIR, 'three@0.187.0'], { stdio: 'inherit' });
}

function buildBundle() {
  ensureThreeVendor();

  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'landing-single-bundle-'));
  try {
    const simDest = path.join(stageDir, 'simulator');
    copyTreeStrippingVersionQuery(path.join(ROOT, 'simulator'), simDest);
    fs.symlinkSync(path.join(VENDOR_DIR, 'node_modules'), path.join(stageDir, 'node_modules'), 'dir');

    // Replace dynamic import() in studio-init.js with static imports so Bun emits a single IIFE script
    const bundleEntry = `
import { DeviceSimulator } from './SimulatorController.js';
import { FallbackSimulator } from './FallbackSimulator.js';

const APP_TO_DEVICE = {
  'signage-kmp': 'android-tv',
  'asset-management': 'z-fold-8',
  'edge-ai-vision': 'pixel-phone',
  'agri-logistics': 'google-book',
};

function bootSimulator() {
  const root = document.getElementById('device-simulator-root');
  if (!root) return;

  const isStandalone = root.dataset.standalone === 'true';
  const params = new URLSearchParams(window.location.search);
  const initialDevice = params.get('device') || root.dataset.initialDevice || 'z-fold-8';
  const initialApp = params.get('app') || root.dataset.initialApp || 'asset-management';
  const initialFinish = params.get('finish');
  const initialBackdrop = params.get('scene') || params.get('backdrop');

  let simulator;
  try {
    simulator = new DeviceSimulator({
      mountEl: root,
      initialDevice,
      initialApp,
      standalone: isStandalone,
    });
  } catch (err) {
    console.warn('Three.js simulator init failed; using CSS 3D fallback.', err);
    simulator = new FallbackSimulator({
      mountEl: root,
      initialDevice,
      initialApp,
      standalone: isStandalone,
    });
  }

  if (initialFinish) simulator.setFinish?.(initialFinish);
  if (initialBackdrop) {
    if (simulator.hasManualScene !== undefined) simulator.hasManualScene = true;
    simulator.setScene?.(initialBackdrop);
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || document.body.classList.contains('motion-paused')) {
    simulator.setMotionPaused(true);
  }

  window.addEventListener('motion:change', (e) => {
    simulator.setMotionPaused(Boolean(e.detail?.paused));
  });

  window.addEventListener('simulator:preview', (e) => {
    const { appId, deviceId } = e.detail || {};
    const targetDevice = deviceId || APP_TO_DEVICE[appId] || 'z-fold-8';
    if (appId) simulator.selectApp(appId, false);
    simulator.selectDevice(targetDevice);
  });

  window.__DEVICE_SIMULATOR__ = simulator;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootSimulator, { once: true });
} else {
  bootSimulator();
}
`;
    const entryPath = path.join(simDest, 'bundle-entry.js');
    const outBundlePath = path.join(stageDir, 'studio-bundle.js');
    fs.writeFileSync(entryPath, bundleEntry, 'utf8');

    execFileSync(
      BUN_BIN,
      ['build', entryPath, '--bundle', '--minify', '--format=iife', '--outfile', outBundlePath],
      { stdio: 'inherit' }
    );

    const htmlRaw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const stylesCss = escapeInlineTag(fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8'), 'style');
    const simCss = escapeInlineTag(fs.readFileSync(path.join(ROOT, 'simulator', 'simulator.css'), 'utf8'), 'style');
    const profileJs = escapeInlineTag(fs.readFileSync(path.join(ROOT, 'profile-data.js'), 'utf8'), 'script');
    const appJs = escapeInlineTag(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'), 'script');
    const studioJs = escapeInlineTag(fs.readFileSync(outBundlePath, 'utf8'), 'script');

    let outHtml = htmlRaw
      // Inline combined CSS stylesheets
      .replace(
        /<link\s+rel="stylesheet"\s+href="styles\.css(?:\?v=\d+)?"\s*\/>\s*<link\s+rel="stylesheet"\s+href="simulator\/simulator\.css(?:\?v=\d+)?"\s*\/>/,
        () => `<style>\n${stylesCss}\n\n${simCss}\n  </style>`
      )
      // Remove external Three.js CDN importmap (Three.js is bundled inline)
      .replace(/\s*<script\s+type="importmap">[\s\S]*?<\/script>/, '')
      // Mark simulator host as single-file export (hides external simulator.html link)
      .replace('id="device-simulator-root"', 'id="device-simulator-root"\n          data-single-file="true"')
      // Inline JS payloads cleanly at end of <body>
      .replace(
        /<script\s+src="profile-data\.js(?:\?v=\d+)?"><\/script>\s*<script\s+src="app\.js(?:\?v=\d+)?"><\/script>\s*<script\s+type="module"\s+src="simulator\/studio-init\.js(?:\?v=\d+)?"><\/script>/,
        () =>
          `<script>\n${profileJs}\n  </script>\n  <script>\n${appJs}\n  </script>\n  <script>\n${studioJs}\n  </script>`
      );

    const distDir = path.join(ROOT, 'dist');
    fs.mkdirSync(distDir, { recursive: true });
    const outHtmlPath = path.join(distDir, 'index.html');
    fs.writeFileSync(outHtmlPath, outHtml, 'utf8');

    const sizeKb = (Buffer.byteLength(outHtml, 'utf8') / 1024).toFixed(1);
    console.log(`Built single-file bundle: ${outHtmlPath} (${sizeKb} KB)`);
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
}

buildBundle();
