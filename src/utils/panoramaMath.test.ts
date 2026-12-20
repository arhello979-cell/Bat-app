import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampAlphaFadeFraction,
  computePanoramaLayoutMetrics,
  getInitialFov,
  isSoftwareRendererString,
} from './panoramaMath';

test('getInitialFov adapts between portrait and landscape viewports', () => {
  assert.equal(getInitialFov(390, 844), 74);
  assert.equal(getInitialFov(1440, 900), 64);
  assert.equal(getInitialFov(800, 0), 64);
});

test('isSoftwareRendererString identifies software WebGL adapters accurately', () => {
  assert.equal(isSoftwareRendererString('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'), true);
  assert.equal(isSoftwareRendererString('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareRendererString('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)'), false);
});

test('computePanoramaLayoutMetrics maintains 2:1 equirectangular proportions', () => {
  const hd = computePanoramaLayoutMetrics(4096);
  assert.equal(hd.width, 4096);
  assert.equal(hd.height, 2048);
  assert.equal(hd.tileW, 1024);
  assert.ok(hd.panelW > hd.tileW);

  const sd = computePanoramaLayoutMetrics(2048);
  assert.equal(sd.width, 2048);
  assert.equal(sd.height, 1024);
  assert.equal(sd.tileW, 512);
});

test('clampAlphaFadeFraction guards bounds cleanly', () => {
  assert.equal(clampAlphaFadeFraction(0, 1000), 0);
  assert.equal(clampAlphaFadeFraction(100, 0), 0);
  assert.equal(clampAlphaFadeFraction(150, 1000, 0.25), 0.15);
  assert.equal(clampAlphaFadeFraction(500, 1000, 0.25), 0.25);
});
