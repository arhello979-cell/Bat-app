import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateJudgeNoteInput,
  validateSavedDiagramInput,
  validateSimulationPresetInput,
} from './firestoreValidation';

test('validateJudgeNoteInput enforces blueprint bounds and rejects invalid IDs or ratings', () => {
  const ok = validateJudgeNoteInput({
    sectionId: 'failsafe',
    title: 'Strong 60C Backup',
    comment: 'Independent mechanical switch removes single-point relay risk.',
    rating: 5,
  });
  assert.equal(ok.valid, true);

  const badRating = validateJudgeNoteInput({
    sectionId: 'failsafe',
    title: 'Test',
    comment: 'Valid text',
    rating: 9,
  });
  assert.equal(badRating.valid, false);

  const badSection = validateJudgeNoteInput({
    sectionId: '../admin',
    title: 'Test',
    comment: 'Valid text',
    rating: 4,
  });
  assert.equal(badSection.valid, false);
});

test('validateSimulationPresetInput clamps numbers and validates enums', () => {
  const res = validateSimulationPresetInput({
    label: 'Warm Summer Garage',
    rigType: 'toto',
    ambientTempC: 44,
    faultInjection: 'thermal_surge',
    explodedAmount: 0.5,
  });
  assert.equal(res.valid, true);
  assert.equal(res.sanitized?.ambientTempC, 44);
});

test('validateSavedDiagramInput rejects empty or oversized SVGs', () => {
  assert.equal(
    validateSavedDiagramInput({ title: 'Test', prompt: 'Show relay', svgContent: '<svg/>' }).valid,
    false,
  );
  assert.equal(
    validateSavedDiagramInput({
      title: 'Test',
      prompt: 'Show relay',
      svgContent: '<svg viewBox="0 0 100 100"></svg>',
    }).valid,
    true,
  );
});
