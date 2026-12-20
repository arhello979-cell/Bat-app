export type RigType = 'toto' | 'inverter';
export type FaultType = 'nominal' | 'overcurrent' | 'thermal_surge' | 'gas_vent' | 'casing_stress';
export type SafetyTier = 'GUARDED' | 'EARLY_WARNING' | 'ACTIVE_CUTOFF' | 'THERMAL_FAILSAFE';

export interface SimulationInput {
  rigType: RigType;
  ambientTempC: number;
  faultInjection: FaultType;
  elapsedSec: number;
}

export interface SimulationSnapshot {
  batteryTempC: number;
  chargeCurrentA: number;
  gasLevelIndex: number; // 0-100 qualitative index (keeps exact software thresholds private)
  casingStressIndex: number; // 0-100 qualitative mechanical strain index
  relayClosed: boolean; // Active relay path closed = power permitted
  bimetallicClosed: boolean; // Physical 60°C NC switch closed = under 60°C
  powerFlowing: boolean;
  safetyTier: SafetyTier;
  statusLabel: string;
  actionSummary: string;
  bimetallicTripTempC: number;
}

export const BIMETALLIC_TRIP_TEMP_C = 60.0;

/**
 * Computes deterministic, physically grounded telemetry for the 3D hardware exhibit.
 * Note: Uses illustrative qualitative safety states for public science fair display,
 * keeping proprietary internal decision thresholds and firmware rules private.
 */
export function computeSafetyState(input: SimulationInput): SimulationSnapshot {
  const { rigType, ambientTempC, faultInjection, elapsedSec } = input;
  const clampedAmbient = Math.max(15, Math.min(55, ambientTempC));
  const baseCurrent = rigType === 'toto' ? 14.5 : 10.2;
  const subtleWave = Math.sin(elapsedSec * 1.4) * 0.25;

  let batteryTempC = clampedAmbient + 6.5 + subtleWave * 0.6;
  let chargeCurrentA = baseCurrent + subtleWave;
  let gasLevelIndex = 8 + Math.round((Math.sin(elapsedSec * 0.9) + 1) * 2);
  let casingStressIndex = 6 + Math.round((Math.cos(elapsedSec * 0.7) + 1) * 2);

  let relayClosed = true;
  let bimetallicClosed = true;
  let safetyTier: SafetyTier = 'GUARDED';
  let statusLabel = 'Charging Supervised';
  let actionSummary =
    'All four sensing channels within guarded envelope. Active relay and 60°C bi-metallic switch remain closed.';

  if (faultInjection === 'overcurrent') {
    chargeCurrentA = rigType === 'toto' ? 28.4 + subtleWave : 21.6 + subtleWave;
    batteryTempC = clampedAmbient + 14.2;
    gasLevelIndex = 24;
    casingStressIndex = 18;
    relayClosed = false;
    bimetallicClosed = batteryTempC < BIMETALLIC_TRIP_TEMP_C;
    safetyTier = bimetallicClosed ? 'ACTIVE_CUTOFF' : 'THERMAL_FAILSAFE';
    statusLabel = 'Active Relay Cutoff';
    actionSummary =
      'Abnormal current spike detected by current monitoring channel. Active relay opened to halt energy flow before heat buildup.';
  } else if (faultInjection === 'gas_vent') {
    gasLevelIndex = 76;
    batteryTempC = clampedAmbient + 12.8;
    chargeCurrentA = 0.0;
    casingStressIndex = 34;
    relayClosed = false;
    bimetallicClosed = batteryTempC < BIMETALLIC_TRIP_TEMP_C;
    safetyTier = bimetallicClosed ? 'ACTIVE_CUTOFF' : 'THERMAL_FAILSAFE';
    statusLabel = 'Gas Pre-Warning Cutoff';
    actionSummary =
      'Elevated off-gassing detected prior to visible smoke. Active relay interrupted charging loop automatically.';
  } else if (faultInjection === 'casing_stress') {
    casingStressIndex = 82;
    gasLevelIndex = 41;
    batteryTempC = clampedAmbient + 11.4;
    chargeCurrentA = 0.0;
    relayClosed = false;
    bimetallicClosed = batteryTempC < BIMETALLIC_TRIP_TEMP_C;
    safetyTier = bimetallicClosed ? 'ACTIVE_CUTOFF' : 'THERMAL_FAILSAFE';
    statusLabel = 'Physical Stress Cutoff';
    actionSummary =
      'Casing expansion/pressure anomaly captured by physical stress sensing. Active relay disengaged charger supply.';
  } else if (faultInjection === 'thermal_surge') {
    // Demonstrate the independent physical 60°C normally closed bi-metallic thermal switch fail-safe
    batteryTempC = Math.max(62.4, clampedAmbient + 28.5) + subtleWave * 0.4;
    gasLevelIndex = 58;
    casingStressIndex = 47;
    chargeCurrentA = 0.0;
    relayClosed = false;
    bimetallicClosed = false;
    safetyTier = 'THERMAL_FAILSAFE';
    statusLabel = '60°C Bi-Metallic Fail-Safe Open';
    actionSummary =
      'Temperature crossed 60°C threshold. Both the active relay and the independent physical normally closed bi-metallic thermal switch snapped open.';
  } else if (clampedAmbient >= 46) {
    // High ambient summer garage triggers early thermal caution or cutoff
    batteryTempC = clampedAmbient + 11.5;
    gasLevelIndex = 32;
    casingStressIndex = 24;
    safetyTier = 'EARLY_WARNING';
    statusLabel = 'High-Ambient Watch';
    actionSummary =
      'Warm ambient enclosure elevated baseline cell temperature. Multi-signal watch heightened with thermal margin active.';
  }

  // Independent mechanical check always enforces >= 60°C cutoff regardless of mode
  if (batteryTempC >= BIMETALLIC_TRIP_TEMP_C) {
    bimetallicClosed = false;
    relayClosed = false;
    chargeCurrentA = 0.0;
    safetyTier = 'THERMAL_FAILSAFE';
    statusLabel = '60°C Bi-Metallic Fail-Safe Open';
  }

  const powerFlowing = relayClosed && bimetallicClosed;
  if (!powerFlowing) {
    chargeCurrentA = 0.0;
  }

  return {
    batteryTempC: Number(batteryTempC.toFixed(1)),
    chargeCurrentA: Number(chargeCurrentA.toFixed(1)),
    gasLevelIndex,
    casingStressIndex,
    relayClosed,
    bimetallicClosed,
    powerFlowing,
    safetyTier,
    statusLabel,
    actionSummary,
    bimetallicTripTempC: BIMETALLIC_TRIP_TEMP_C,
  };
}
