import type { FaultType, RigType } from './simulation';

export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  authorNameMax: 80,
  sectionIdMax: 64,
  titleMax: 120,
  commentMax: 1200,
  presetLabelMax: 80,
  diagramPromptMax: 400,
  svgMaxLength: 200000,
} as const;

export interface JudgeNoteInput {
  sectionId: string;
  title: string;
  comment: string;
  rating: number;
}

export function validateJudgeNoteInput(input: JudgeNoteInput): {
  valid: boolean;
  error?: string;
  sanitized?: JudgeNoteInput;
} {
  const sectionId = input.sectionId.trim();
  const title = input.title.trim();
  const comment = input.comment.trim();
  const rating = Math.round(Number(input.rating));

  if (!BLUEPRINT_LIMITS.idPattern.test(sectionId) || sectionId.length > BLUEPRINT_LIMITS.sectionIdMax) {
    return { valid: false, error: 'Please select a valid exhibit section.' };
  }
  if (title.length < 1 || title.length > BLUEPRINT_LIMITS.titleMax) {
    return { valid: false, error: `Title must be between 1 and ${BLUEPRINT_LIMITS.titleMax} characters.` };
  }
  if (comment.length < 1 || comment.length > BLUEPRINT_LIMITS.commentMax) {
    return { valid: false, error: `Note must be between 1 and ${BLUEPRINT_LIMITS.commentMax} characters.` };
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { valid: false, error: 'Rating must be an integer between 1 and 5.' };
  }
  return {
    valid: true,
    sanitized: { sectionId, title, comment, rating },
  };
}

export interface SimulationPresetInput {
  label: string;
  rigType: RigType;
  ambientTempC: number;
  faultInjection: FaultType;
  explodedAmount: number;
}

const VALID_FAULTS: FaultType[] = ['nominal', 'overcurrent', 'thermal_surge', 'gas_vent', 'casing_stress'];

export function validateSimulationPresetInput(input: SimulationPresetInput): {
  valid: boolean;
  error?: string;
  sanitized?: SimulationPresetInput;
} {
  const label = input.label.trim();
  if (label.length < 1 || label.length > BLUEPRINT_LIMITS.presetLabelMax) {
    return { valid: false, error: `Preset name must be 1-${BLUEPRINT_LIMITS.presetLabelMax} characters.` };
  }
  if (input.rigType !== 'toto' && input.rigType !== 'inverter') {
    return { valid: false, error: 'Invalid rig type.' };
  }
  if (!VALID_FAULTS.includes(input.faultInjection)) {
    return { valid: false, error: 'Invalid fault type.' };
  }
  const ambientTempC = Math.max(15, Math.min(55, Number(input.ambientTempC) || 28));
  const explodedAmount = Math.max(0, Math.min(1, Number(input.explodedAmount) || 0));

  return {
    valid: true,
    sanitized: {
      label,
      rigType: input.rigType,
      ambientTempC,
      faultInjection: input.faultInjection,
      explodedAmount,
    },
  };
}

export function validateSavedDiagramInput(input: {
  title: string;
  prompt: string;
  svgContent: string;
}): { valid: boolean; error?: string; sanitized?: { title: string; prompt: string; svgContent: string } } {
  const title = input.title.trim();
  const prompt = input.prompt.trim();
  const svgContent = input.svgContent.trim();

  if (title.length < 1 || title.length > BLUEPRINT_LIMITS.titleMax) {
    return { valid: false, error: `Diagram title must be 1-${BLUEPRINT_LIMITS.titleMax} characters.` };
  }
  if (prompt.length < 1 || prompt.length > BLUEPRINT_LIMITS.diagramPromptMax) {
    return { valid: false, error: `Prompt must be 1-${BLUEPRINT_LIMITS.diagramPromptMax} characters.` };
  }
  if (svgContent.length < 10 || svgContent.length > BLUEPRINT_LIMITS.svgMaxLength) {
    return { valid: false, error: 'SVG payload exceeds valid bounds.' };
  }
  return {
    valid: true,
    sanitized: { title, prompt, svgContent },
  };
}
