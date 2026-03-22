import { defineCatalog } from '@json-render/core';
import { schema } from '@json-render/react';
import { shadcnComponentDefinitions } from '@json-render/shadcn/catalog';
import { z } from 'zod';

// Custom inspection component definitions
const inspectionComponentDefinitions = {
  PhotoRequest: {
    props: z.object({
      prompt: z.string(),
      area: z.string(),
      itemId: z.string().nullable(),
      tips: z.array(z.string()).nullable(),
    }),
    description: 'Request user to photograph area. Shows camera UI.',
    example: { prompt: 'Take a photo of the entry door', area: 'Exterior', itemId: 'entry-door', tips: ['Include full frame'] },
  },
  
  RatingButtons: {
    props: z.object({
      question: z.string(),
      itemId: z.string(),
      stepDescription: z.string().nullable(),
    }),
    description: 'Good/Concern/Fail rating buttons.',
    example: { question: 'Is the door seal intact?', itemId: 'entry-door', stepDescription: 'Check seal condition' },
  },
  
  ExplanationRequest: {
    props: z.object({
      prompt: z.string(),
      itemId: z.string(),
      rating: z.enum(['concern', 'fail']),
      placeholder: z.string().nullable(),
    }),
    description: 'Request explanation after Concern/Fail rating.',
    example: { prompt: 'What issue did you find?', itemId: 'entry-door', rating: 'concern', placeholder: 'Describe the problem...' },
  },
  
  PhotoAnalysis: {
    props: z.object({
      analysis: z.string(),
      suggestions: z.array(z.string()),
      hasIssues: z.boolean().nullable(),
    }),
    description: 'AI analysis of submitted photo.',
    example: { analysis: 'I can see the entry door area.', suggestions: ['Check seal', 'Test lock'], hasIssues: false },
  },
  
  InspectionSummary: {
    props: z.object({
      itemTitle: z.string(),
      status: z.enum(['good', 'concern', 'fail']),
      notes: z.string().nullable(),
      photoCount: z.number().nullable(),
    }),
    description: 'Summary of inspection item result.',
    example: { itemTitle: 'Entry Door', status: 'good', notes: null, photoCount: 2 },
  },
  
  NavigationSuggestion: {
    props: z.object({
      suggestions: z.array(z.object({
        zoneId: z.string(),
        zoneName: z.string(),
        itemId: z.string(),
        itemTitle: z.string(),
        reason: z.string().nullable(),
      })),
      message: z.string().nullable(),
    }),
    description: 'Suggest next inspection areas.',
    example: { suggestions: [{ zoneId: 'exterior', zoneName: 'Exterior', itemId: 'entry-steps', itemTitle: 'Entry Steps', reason: 'Nearby item' }], message: 'What next?' },
  },
  
  ProgressOverview: {
    props: z.object({
      totalItems: z.number(),
      completedItems: z.number(),
      concernCount: z.number(),
      failCount: z.number(),
      message: z.string().nullable(),
    }),
    description: 'Overall inspection progress display.',
    example: { totalItems: 93, completedItems: 10, concernCount: 1, failCount: 0, message: 'Good progress!' },
  },
};

// Custom action definitions
const inspectionActionDefinitions = {
  takePhoto: {
    params: z.object({
      itemId: z.string().nullable(),
      area: z.string(),
    }),
    description: 'Open camera to take photo',
  },
  
  submitRating: {
    params: z.object({
      itemId: z.string(),
      rating: z.enum(['good', 'concern', 'fail']),
    }),
    description: 'Submit rating for inspection item',
  },
  
  submitExplanation: {
    params: z.object({
      itemId: z.string(),
      explanation: z.string(),
    }),
    description: 'Submit explanation for concern/fail',
  },
  
  navigateTo: {
    params: z.object({
      zoneId: z.string(),
      itemId: z.string(),
    }),
    description: 'Navigate to inspection area',
  },
};

// Combine shadcn + custom components into catalog
export const inspectionCatalog = defineCatalog(schema, {
  components: {
    // Shadcn layout/text components
    ...shadcnComponentDefinitions,
    // Custom inspection components  
    ...inspectionComponentDefinitions,
  },
  actions: inspectionActionDefinitions,
});

// Export type
export type InspectionCatalog = typeof inspectionCatalog;
