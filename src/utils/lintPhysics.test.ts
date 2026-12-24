import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  computeAnchoredPlacement,
  createTrailParticle,
  getLintTarget,
  stepLintMotion,
  stepTrailParticles,
} from './lintPhysics';
import { getLintTheme, isValidLintColorId } from './lintThemes';

test('clamp restricts numbers within bounds', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-4, 0, 10), 0);
  assert.equal(clamp(22, 0, 10), 10);
});

test('stepLintMotion glides toward target and clamps tilt', () => {
  const viewport = { width: 1440, height: 900 };
  const initial = { x: 200, y: 200, vx: 0, vy: 0, tilt: 0 };
  const target = { x: 600, y: 300 };

  const next = stepLintMotion(initial, target, 0.016, viewport);
  assert.ok(next.x > initial.x, 'should move right toward target');
  assert.ok(next.y > initial.y, 'should move down toward target');
  assert.ok(next.tilt >= -16 && next.tilt <= 16, 'tilt should remain bounded');
});

test('getLintTarget keeps Lint pinned at top or resting in sleep corner', () => {
  const viewport = { width: 1440, height: 900 };
  const cursor = { x: 900, y: 700 };

  const pinned = getLintTarget('pinned', cursor, viewport, false, false, null, false);
  assert.equal(pinned.x, 720);
  assert.equal(pinned.y, 122);

  const sleeping = getLintTarget('sleep', cursor, viewport, false, false, null, false);
  assert.ok(sleeping.x > 1200, 'sleeping perch should sit near right corner');
  assert.ok(sleeping.y > 760, 'sleeping perch should sit near bottom corner');

  const welcomeDesktop = getLintTarget('follow', cursor, viewport, false, false, null, true);
  assert.ok(welcomeDesktop.x >= 900, 'welcome target should sit in open right-hand desktop stage');
  assert.ok(welcomeDesktop.y <= 260, 'welcome target should sit cleanly in upper hero area');
});

test('computeAnchoredPlacement positions chat below Lint when space permits and flips above near bottom', () => {
  const desktop = { width: 1440, height: 900 };
  const highAnchor = { x: 720, y: 180 };
  const below = computeAnchoredPlacement(highAnchor, 356, 380, desktop);
  assert.equal(below.placement, 'below');
  assert.ok(below.top > highAnchor.y);

  const lowAnchor = { x: 720, y: 800 };
  const above = computeAnchoredPlacement(lowAnchor, 356, 380, desktop);
  assert.equal(above.placement, 'above');
  assert.ok(above.top < lowAnchor.y);
});

test('computeAnchoredPlacement clamps cleanly on narrow mobile viewports', () => {
  const mobile = { width: 390, height: 844 };
  const nearRight = { x: 360, y: 200 };
  const placed = computeAnchoredPlacement(nearRight, 360, 340, mobile);
  assert.ok(placed.left >= 14);
  assert.ok(placed.left + placed.width <= mobile.width - 14);
});

test('trail particles spawn and expire properly', () => {
  const particle = createTrailParticle(
    { x: 300, y: 300 },
    { x: 120, y: 40 },
    ['#60a5fa', '#818cf8'],
    0.42
  );
  assert.equal(particle.life, 0);
  assert.ok(particle.maxLife > 0);

  const aged = stepTrailParticles([particle], 0.04);
  assert.equal(aged.length, 1);
  assert.ok(aged[0].life > 0);

  const expired = stepTrailParticles([{ ...particle, life: particle.maxLife }], 0.02);
  assert.equal(expired.length, 0);
});

test('lint theme lookup validates ids and falls back safely', () => {
  assert.equal(isValidLintColorId('mint'), true);
  assert.equal(isValidLintColorId('unknown-color'), false);
  assert.equal(getLintTheme('coral').id, 'coral');
  assert.equal(getLintTheme('invalid').id, 'sky');
});
