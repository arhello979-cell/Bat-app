import test from 'node:test';
import assert from 'node:assert/strict';
import { BIMETALLIC_TRIP_TEMP_C, computeSafetyState } from './simulation';

test('nominal overnight Toto charging stays GUARDED with relay and 60°C switch closed', () => {
  const snap = computeSafetyState({
    rigType: 'toto',
    ambientTempC: 28,
    faultInjection: 'nominal',
    elapsedSec: 1.0,
  });
  assert.equal(snap.safetyTier, 'GUARDED');
  assert.equal(snap.relayClosed, true);
  assert.equal(snap.bimetallicClosed, true);
  assert.equal(snap.powerFlowing, true);
  assert.ok(snap.chargeCurrentA > 10);
  assert.ok(snap.batteryTempC < BIMETALLIC_TRIP_TEMP_C);
});

test('overcurrent fault trips active relay cutoff while bi-metallic stays closed below 60°C', () => {
  const snap = computeSafetyState({
    rigType: 'inverter',
    ambientTempC: 26,
    faultInjection: 'overcurrent',
    elapsedSec: 2.0,
  });
  assert.equal(snap.safetyTier, 'ACTIVE_CUTOFF');
  assert.equal(snap.relayClosed, false);
  assert.equal(snap.bimetallicClosed, true);
  assert.equal(snap.powerFlowing, false);
  assert.equal(snap.chargeCurrentA, 0);
});

test('thermal surge >= 60°C triggers independent bi-metallic thermal switch fail-safe', () => {
  const snap = computeSafetyState({
    rigType: 'toto',
    ambientTempC: 36,
    faultInjection: 'thermal_surge',
    elapsedSec: 0.5,
  });
  assert.ok(snap.batteryTempC >= BIMETALLIC_TRIP_TEMP_C);
  assert.equal(snap.bimetallicClosed, false);
  assert.equal(snap.relayClosed, false);
  assert.equal(snap.powerFlowing, false);
  assert.equal(snap.safetyTier, 'THERMAL_FAILSAFE');
});

test('extreme ambient heat >= 54°C enforces 60°C bi-metallic mechanical cutoff even on nominal mode', () => {
  const snap = computeSafetyState({
    rigType: 'inverter',
    ambientTempC: 54,
    faultInjection: 'nominal',
    elapsedSec: 0,
  });
  assert.ok(snap.batteryTempC >= BIMETALLIC_TRIP_TEMP_C);
  assert.equal(snap.bimetallicClosed, false);
  assert.equal(snap.powerFlowing, false);
  assert.equal(snap.safetyTier, 'THERMAL_FAILSAFE');
});
