import { z } from 'zod';

// Inspection status for each item
export type InspectionStatus = 'pending' | 'good' | 'concern' | 'fail';

// Tool input schemas
export const requestPhotoSchema = z.object({
  area: z.string().describe('The area or component to photograph'),
  guidance: z.string().describe('What the user should capture in the photo'),
  zoneId: z.string().nullable().describe('The zone ID this relates to'),
  itemId: z.string().nullable().describe('The item ID this relates to'),
});

export const rateStepSchema = z.object({
  itemId: z.string().describe('The inspection item ID'),
  itemTitle: z.string().describe('Human readable title of the item'),
  question: z.string().describe('The specific question being asked'),
  context: z.string().nullable().describe('Additional context about what to check'),
});

export const confirmRatingSchema = z.object({
  itemId: z.string().describe('The inspection item ID'),
  rating: z.enum(['good', 'concern', 'fail']).describe('The rating given'),
  requiresExplanation: z.boolean().describe('Whether explanation is needed'),
});

export const requestExplanationSchema = z.object({
  itemId: z.string().describe('The inspection item ID'),
  rating: z.enum(['concern', 'fail']).describe('The rating that needs explanation'),
  prompt: z.string().describe('Question to ask about the issue'),
});

export const suggestNextAreaSchema = z.object({
  suggestions: z.array(z.object({
    zoneId: z.string(),
    zoneName: z.string(),
    itemId: z.string().nullable(),
    itemTitle: z.string().nullable(),
    reason: z.string(),
  })).describe('Suggested next areas to inspect'),
  canContinueCurrent: z.boolean().describe('Whether there are more items in current area'),
});

export const showProgressSchema = z.object({
  show: z.boolean().describe('Whether to show the progress sidebar'),
});

// Inferred types
export type RequestPhotoInput = z.infer<typeof requestPhotoSchema>;
export type RateStepInput = z.infer<typeof rateStepSchema>;
export type ConfirmRatingInput = z.infer<typeof confirmRatingSchema>;
export type RequestExplanationInput = z.infer<typeof requestExplanationSchema>;
export type SuggestNextAreaInput = z.infer<typeof suggestNextAreaSchema>;
export type ShowProgressInput = z.infer<typeof showProgressSchema>;

// Inspection result stored per item
export interface InspectionResult {
  itemId: string;
  status: InspectionStatus;
  explanation?: string;
  photos: string[]; // base64 data URLs
  timestamp: number;
}

// Zone progress
export interface ZoneProgress {
  zoneId: string;
  zoneName: string;
  totalItems: number;
  completed: number;
  concerns: number;
  failures: number;
}
