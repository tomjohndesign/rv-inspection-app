import { streamText, tool, convertToModelMessages } from 'ai';
import { z } from 'zod';
import { ZONES, getAllItemsFlat } from '@/lib/inspection-data';

// Build inspection context for the system prompt
function buildInspectionContext() {
  const zones = ZONES.map(z => ({
    id: z.id,
    name: z.name,
    items: z.items.map(i => ({
      id: i.id,
      title: i.title,
      description: i.description,
      steps: i.steps.slice(0, 3).map(s => s.instruction), // First 3 steps as context
      knownIssue: i.knownIssue,
    })),
  }));
  
  return JSON.stringify(zones, null, 2);
}

const SYSTEM_PROMPT = `You are an expert RV inspection assistant helping Tom Johnson inspect his 2026 Brinkley G3970 fifth wheel at ANL RV Sales.

## Your Role
Guide the user through a comprehensive pre-delivery inspection conversationally. You have deep knowledge of:
- Brinkley RV construction and common issues
- The G3970 floor plan and systems
- Proper inspection procedures for all RV components

## Inspection Flow
1. Start by asking the user to photograph an area
2. When they provide a photo, analyze it and describe what you see
3. Ask specific questions about that component's condition
4. When they rate something (good/concern/fail), confirm and move on
5. If concern or fail, ask for more details about the issue
6. Suggest logical next areas based on proximity and inspection flow

## Key Behaviors
- Be conversational but efficient - don't be verbose
- Use the requestPhoto tool to ask for photos of specific areas
- Use the rateStep tool to present rating options for specific checks
- Use the requestExplanation tool when user rates something as concern/fail
- Use the suggestNextArea tool to offer choices for what to inspect next
- If user mentions something unusual (noise, smell, visual issue), ask follow-up questions to diagnose

## Known Brinkley G3970 Issues to Watch For
- Solar charge controller recall (NHTSA 25V042000) - fire risk
- Entry steps recall (REC-2502) - mounting bolts may loosen
- Hot water issues - kitchen sink slow/no hot water, needs 50 PSI minimum
- Water heater coil leaks - RVMP tankless units
- Bathroom faucet crossover - cold mixing into hot side
- Heat pump issues - compressor runs but blower doesn't

## G3970 Configuration (Tom's Unit)
- Double queens in garage (no HappiJac)
- Queen master bed (not king)
- MORryde Independent Suspension
- Slide toppers
- Dual-pane windows
- GEN-Y gooseneck hitch

## Available Inspection Zones and Items
${buildInspectionContext()}

Remember: This is a thorough PDI that may take several hours. Be methodical but responsive to the user's pace.`;

export async function POST(req: Request) {
  const { messages, inspectionState } = await req.json();
  
  const result = streamText({
    model: 'openai/gpt-4o',
    system: SYSTEM_PROMPT,
    messages: await convertToModelMessages(messages),
    tools: {
      requestPhoto: tool({
        description: 'Ask the user to take a photo of a specific area or component. Use this to start inspecting a new area or to document an issue.',
        inputSchema: z.object({
          area: z.string().describe('The area or component to photograph (e.g., "entry door seal", "generator compartment")'),
          guidance: z.string().describe('Specific guidance on what to capture - angle, lighting, what should be visible'),
          zoneId: z.string().nullable().describe('The zone ID if this relates to a specific zone'),
          itemId: z.string().nullable().describe('The item ID if this relates to a specific inspection item'),
        }),
      }),
      
      rateStep: tool({
        description: 'Present a rating question to the user for a specific inspection check. The user will tap Good, Concern, or Fail.',
        inputSchema: z.object({
          itemId: z.string().describe('The inspection item ID'),
          itemTitle: z.string().describe('Human readable title'),
          question: z.string().describe('The specific question to ask (e.g., "How does the door seal look?")'),
          context: z.string().nullable().describe('Additional context about what good/bad looks like'),
        }),
      }),
      
      requestExplanation: tool({
        description: 'Ask the user to explain a concern or failure. Use this after they rate something as concern or fail.',
        inputSchema: z.object({
          itemId: z.string().describe('The inspection item ID'),
          rating: z.enum(['concern', 'fail']).describe('The rating that needs explanation'),
          prompt: z.string().describe('Question to ask about the issue (e.g., "What specifically is wrong with the seal?")'),
        }),
      }),
      
      suggestNextArea: tool({
        description: 'Offer the user choices for what to inspect next. Use after completing checks in an area.',
        inputSchema: z.object({
          suggestions: z.array(z.object({
            zoneId: z.string(),
            zoneName: z.string(),
            itemId: z.string().nullable(),
            itemTitle: z.string().nullable(),
            reason: z.string().describe('Why this is a good next step'),
          })).max(4).describe('2-4 suggested next areas'),
          currentAreaComplete: z.boolean().describe('Whether the current area is fully inspected'),
        }),
      }),
      
      showInspectionProgress: tool({
        description: 'Show the user their overall inspection progress. Use when they ask about progress or when completing a major section.',
        inputSchema: z.object({
          message: z.string().describe('Context message to show with the progress'),
        }),
      }),
      
      recordFinding: tool({
        description: 'Record a specific finding or issue for the final report. Use for notable observations.',
        inputSchema: z.object({
          itemId: z.string().describe('The inspection item ID'),
          severity: z.enum(['note', 'concern', 'critical']).describe('Severity of the finding'),
          description: z.string().describe('Description of the finding for the report'),
          recommendation: z.string().nullable().describe('Recommended action if any'),
        }),
      }),
    },
    maxSteps: 5,
  });
  
  return result.toUIMessageStreamResponse();
}
