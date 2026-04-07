import { ZONES, type InspectionZone, type InspectionItem, type InspectionStep } from './inspection-data';

export interface StepPosition {
  zoneIndex: number;
  itemIndex: number;
  stepIndex: number;
}

export interface CurrentStepData {
  zone: InspectionZone;
  item: InspectionItem;
  step: InspectionStep;
  position: StepPosition;
  stepNumber: number; // 1-indexed for display
  totalStepsInItem: number;
  totalStepsOverall: number;
  currentStepOverall: number; // 1-indexed
  isFirstStep: boolean;
  isLastStep: boolean;
  isFirstStepInItem: boolean;
  isLastStepInItem: boolean;
}

// Pre-compute total steps for efficiency
const TOTAL_STEPS = ZONES.reduce(
  (total, zone) => total + zone.items.reduce((itemTotal, item) => itemTotal + item.steps.length, 0),
  0
);

/**
 * Get the initial position (first step of first item of first zone)
 */
export function getInitialPosition(): StepPosition {
  return { zoneIndex: 0, itemIndex: 0, stepIndex: 0 };
}

/**
 * Get step data at a given position
 */
export function getStepAtPosition(position: StepPosition): CurrentStepData | null {
  const zone = ZONES[position.zoneIndex];
  if (!zone) return null;

  const item = zone.items[position.itemIndex];
  if (!item) return null;

  const step = item.steps[position.stepIndex];
  if (!step) return null;

  // Calculate overall step number
  let currentStepOverall = 0;
  for (let z = 0; z < position.zoneIndex; z++) {
    for (const i of ZONES[z].items) {
      currentStepOverall += i.steps.length;
    }
  }
  for (let i = 0; i < position.itemIndex; i++) {
    currentStepOverall += zone.items[i].steps.length;
  }
  currentStepOverall += position.stepIndex + 1;

  // Check if first/last overall
  const isFirstStep = position.zoneIndex === 0 && position.itemIndex === 0 && position.stepIndex === 0;
  const isLastZone = position.zoneIndex === ZONES.length - 1;
  const isLastItemInZone = position.itemIndex === zone.items.length - 1;
  const isLastStepInItem = position.stepIndex === item.steps.length - 1;
  const isLastStep = isLastZone && isLastItemInZone && isLastStepInItem;

  return {
    zone,
    item,
    step,
    position,
    stepNumber: position.stepIndex + 1,
    totalStepsInItem: item.steps.length,
    totalStepsOverall: TOTAL_STEPS,
    currentStepOverall,
    isFirstStep,
    isLastStep,
    isFirstStepInItem: position.stepIndex === 0,
    isLastStepInItem,
  };
}

/**
 * Navigate to the next step (deterministic, no AI needed)
 */
export function getNextPosition(current: StepPosition): StepPosition | null {
  const zone = ZONES[current.zoneIndex];
  if (!zone) return null;

  const item = zone.items[current.itemIndex];
  if (!item) return null;

  // Try next step in current item
  if (current.stepIndex < item.steps.length - 1) {
    return { ...current, stepIndex: current.stepIndex + 1 };
  }

  // Try next item in current zone
  if (current.itemIndex < zone.items.length - 1) {
    return { ...current, itemIndex: current.itemIndex + 1, stepIndex: 0 };
  }

  // Try next zone
  if (current.zoneIndex < ZONES.length - 1) {
    return { zoneIndex: current.zoneIndex + 1, itemIndex: 0, stepIndex: 0 };
  }

  // Already at the end
  return null;
}

/**
 * Navigate to the previous step (deterministic, no AI needed)
 */
export function getPreviousPosition(current: StepPosition): StepPosition | null {
  // Try previous step in current item
  if (current.stepIndex > 0) {
    return { ...current, stepIndex: current.stepIndex - 1 };
  }

  // Try previous item in current zone
  if (current.itemIndex > 0) {
    const prevItemIndex = current.itemIndex - 1;
    const prevItem = ZONES[current.zoneIndex].items[prevItemIndex];
    return { ...current, itemIndex: prevItemIndex, stepIndex: prevItem.steps.length - 1 };
  }

  // Try previous zone
  if (current.zoneIndex > 0) {
    const prevZoneIndex = current.zoneIndex - 1;
    const prevZone = ZONES[prevZoneIndex];
    const lastItemIndex = prevZone.items.length - 1;
    const lastItem = prevZone.items[lastItemIndex];
    return {
      zoneIndex: prevZoneIndex,
      itemIndex: lastItemIndex,
      stepIndex: lastItem.steps.length - 1,
    };
  }

  // Already at the beginning
  return null;
}

/**
 * Find a position by item ID
 */
export function getPositionByItemId(itemId: string): StepPosition | null {
  for (let z = 0; z < ZONES.length; z++) {
    const zone = ZONES[z];
    for (let i = 0; i < zone.items.length; i++) {
      if (zone.items[i].id === itemId) {
        return { zoneIndex: z, itemIndex: i, stepIndex: 0 };
      }
    }
  }
  return null;
}

/**
 * Find positions matching a search query (for when AI classifies user intent as "goToItem")
 */
export function findMatchingItems(query: string): Array<{ item: InspectionItem; position: StepPosition }> {
  const normalizedQuery = query.toLowerCase();
  const matches: Array<{ item: InspectionItem; position: StepPosition }> = [];

  for (let z = 0; z < ZONES.length; z++) {
    const zone = ZONES[z];
    for (let i = 0; i < zone.items.length; i++) {
      const item = zone.items[i];
      const searchableText = `${item.title} ${item.description} ${item.location}`.toLowerCase();
      if (searchableText.includes(normalizedQuery)) {
        matches.push({ item, position: { zoneIndex: z, itemIndex: i, stepIndex: 0 } });
      }
    }
  }

  return matches;
}

/**
 * Get all zones for navigation/overview
 */
export function getAllZones(): InspectionZone[] {
  return ZONES;
}

/**
 * Get zone by ID
 */
export function getZoneById(zoneId: string): InspectionZone | null {
  return ZONES.find(z => z.id === zoneId) || null;
}

/**
 * Serialize position to string for storage
 */
export function positionToString(position: StepPosition): string {
  return `${position.zoneIndex}:${position.itemIndex}:${position.stepIndex}`;
}

/**
 * Deserialize position from string
 */
export function stringToPosition(str: string): StepPosition | null {
  const parts = str.split(':').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return { zoneIndex: parts[0], itemIndex: parts[1], stepIndex: parts[2] };
}
