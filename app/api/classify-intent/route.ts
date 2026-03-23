import { generateObject } from 'ai';
import { z } from 'zod';

// Intent schema - what actions the user might want
const IntentSchema = z.object({
  intent: z.enum([
    'nextStep',      // User wants to move to next step
    'previousStep',  // User wants to go back
    'goToItem',      // User wants to jump to a specific item
    'goToZone',      // User wants to jump to a specific zone
    'markPass',      // User wants to mark current step as pass
    'markConcern',   // User wants to mark with concern
    'markFail',      // User wants to mark as fail
    'askQuestion',   // User has a genuine question (fallback)
    'unknown',       // Can't determine intent
  ]),
  targetItemKeyword: z.string().optional().describe('Keyword for item to navigate to, if intent is goToItem'),
  targetZoneKeyword: z.string().optional().describe('Keyword for zone to navigate to, if intent is goToZone'),
  explanation: z.string().optional().describe('For concern/fail, the user explanation text'),
});

export type Intent = z.infer<typeof IntentSchema>;

export async function POST(req: Request) {
  try {
    const { userInput, currentItem, currentStep } = await req.json();

    if (!userInput || typeof userInput !== 'string') {
      return Response.json({ error: 'userInput is required' }, { status: 400 });
    }

    // Use GPT-4o-mini for fast, cheap intent classification
    const result = await generateObject({
      model: 'openai/gpt-4o-mini',
      schema: IntentSchema,
      system: `You classify user intent for an RV inspection app. The user is inspecting an RV step-by-step.
      
Current context:
- Item: ${currentItem || 'unknown'}
- Step: ${currentStep || 'unknown'}

Classify what the user wants to do. Be precise. If they mention a specific item (like "hitch", "door", "slides"), extract that keyword.
If they describe a problem or issue with the current step, that's likely a concern or fail with explanation.`,
      prompt: userInput,
      maxTokens: 100, // Keep response small and fast
    });

    return Response.json(result.object);
  } catch (error) {
    console.error('Intent classification error:', error);
    return Response.json(
      { intent: 'unknown', error: 'Failed to classify intent' },
      { status: 500 }
    );
  }
}
