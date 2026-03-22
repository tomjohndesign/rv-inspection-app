import { defineCatalog } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { shadcnComponentDefinitions } from '@json-render/shadcn/catalog';
import { z } from 'zod';

// Define the inspection-specific catalog with shadcn components + custom inspection components
export const inspectionCatalog = defineCatalog(schema, {
  components: {
    // Standard shadcn components for layout and text
    Card: shadcnComponentDefinitions.Card,
    Stack: shadcnComponentDefinitions.Stack,
    Heading: shadcnComponentDefinitions.Heading,
    Text: shadcnComponentDefinitions.Text,
    Button: shadcnComponentDefinitions.Button,
    ButtonGroup: shadcnComponentDefinitions.ButtonGroup,
    Alert: shadcnComponentDefinitions.Alert,
    Badge: shadcnComponentDefinitions.Badge,
    Separator: shadcnComponentDefinitions.Separator,
    Progress: shadcnComponentDefinitions.Progress,
    Image: shadcnComponentDefinitions.Image,
    Input: shadcnComponentDefinitions.Input,
    Textarea: shadcnComponentDefinitions.Textarea,
    
    // Custom inspection components
    PhotoRequest: {
      props: z.object({
        prompt: z.string().describe('What the user should photograph'),
        area: z.string().describe('The area/zone being inspected'),
        itemId: z.string().nullable().describe('The inspection item ID if applicable'),
        tips: z.array(z.string()).nullable().describe('Optional tips for taking a good photo'),
      }),
      description: 'Request the user to take a photo of a specific area or component. Shows camera UI.',
    },
    
    RatingButtons: {
      props: z.object({
        question: z.string().describe('The question being asked'),
        itemId: z.string().describe('The inspection item ID'),
        stepDescription: z.string().nullable().describe('Description of what is being rated'),
      }),
      description: 'Three-button rating interface: Good, Concern, or Fail. Use for binary inspection decisions.',
    },
    
    ExplanationRequest: {
      props: z.object({
        prompt: z.string().describe('What explanation is needed'),
        itemId: z.string().describe('The inspection item ID'),
        rating: z.enum(['concern', 'fail']).describe('The rating that triggered this request'),
        placeholder: z.string().nullable().describe('Placeholder text for the input'),
      }),
      description: 'Request a text explanation from the user, typically after a Concern or Fail rating.',
    },
    
    PhotoAnalysis: {
      props: z.object({
        analysis: z.string().describe('AI analysis of the photo'),
        suggestions: z.array(z.string()).describe('What to look for or check'),
        hasIssues: z.boolean().nullable().describe('Whether potential issues were detected'),
      }),
      description: 'Display AI analysis of a user-submitted photo with suggestions for what to inspect.',
    },
    
    InspectionSummary: {
      props: z.object({
        itemTitle: z.string().describe('The item that was inspected'),
        status: z.enum(['good', 'concern', 'fail']).describe('Final status'),
        notes: z.string().nullable().describe('Any notes or explanations'),
        photoCount: z.number().nullable().describe('Number of photos attached'),
      }),
      description: 'Summary card showing the result of an inspection item.',
    },
    
    NavigationSuggestion: {
      props: z.object({
        suggestions: z.array(z.object({
          zoneId: z.string(),
          zoneName: z.string(),
          itemId: z.string(),
          itemTitle: z.string(),
          reason: z.string().nullable(),
        })).describe('Suggested next areas to inspect'),
        message: z.string().nullable().describe('Optional message explaining the suggestions'),
      }),
      description: 'Suggest next areas to inspect with navigation buttons.',
    },
    
    ProgressOverview: {
      props: z.object({
        totalItems: z.number(),
        completedItems: z.number(),
        concernCount: z.number(),
        failCount: z.number(),
        message: z.string().nullable(),
      }),
      description: 'Show overall inspection progress with counts.',
    },
  },
  
  actions: {
    takePhoto: {
      params: z.object({
        itemId: z.string().nullable(),
        area: z.string(),
      }),
      description: 'Open camera to take a photo',
    },
    
    submitRating: {
      params: z.object({
        itemId: z.string(),
        rating: z.enum(['good', 'concern', 'fail']),
      }),
      description: 'Submit a rating for an inspection item',
    },
    
    submitExplanation: {
      params: z.object({
        itemId: z.string(),
        explanation: z.string(),
      }),
      description: 'Submit an explanation for a concern or failure',
    },
    
    navigateTo: {
      params: z.object({
        zoneId: z.string(),
        itemId: z.string(),
      }),
      description: 'Navigate to a specific inspection area',
    },
    
    generateReport: {
      params: z.object({}),
      description: 'Generate the final inspection report',
    },
  },
});

// Export type for the spec
export type InspectionSpec = typeof inspectionCatalog extends { _spec: infer S } ? S : never;
