import { streamText } from 'ai';
import { ZONES } from '@/lib/inspection-data';

// Constants
const MAX_MESSAGE_LENGTH = 2000;
const MAX_MESSAGES = 50;

// Build detailed inspection context for the system prompt
function buildInspectionContext() {
  try {
    const zones = ZONES.map(z => ({
      id: z.id,
      name: z.name,
      items: z.items.map(i => ({
        id: i.id,
        title: i.title,
        description: i.description,
        location: i.location,
        knownIssue: i.knownIssue,
        manufacturerNote: i.manufacturerNote,
        steps: i.steps.map((s, idx) => ({
          stepNumber: idx + 1,
          instruction: s.instruction,
          details: s.details,
          expectedResult: s.expectedResult,
          warningNote: s.warningNote,
        })),
      })),
    }));
    
    return JSON.stringify(zones, null, 2);
  } catch (error) {
    console.error('[v0] Error building inspection context:', error);
    return '[]';
  }
}

// Sanitize user message to prevent prompt injection
function sanitizeUserMessage(message: string): string {
  if (typeof message !== 'string') return '';
  
  let sanitized = message
    .replace(/system\s*:/gi, '[filtered]')
    .replace(/assistant\s*:/gi, '[filtered]')
    .replace(/\[INST\]/gi, '')
    .replace(/\[\/INST\]/gi, '')
    .replace(/<<SYS>>/gi, '')
    .replace(/<<\/SYS>>/gi, '')
    .replace(/\{"op"\s*:/gi, '')
    .replace(/\{"path"\s*:/gi, '');
  
  if (sanitized.length > MAX_MESSAGE_LENGTH) {
    sanitized = sanitized.substring(0, MAX_MESSAGE_LENGTH);
  }
  
  return sanitized.trim();
}

// Validate request body
function validateRequest(body: unknown): { 
  valid: boolean; 
  error?: string; 
  messages?: Array<{ role: string; content: string }>;
} {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body' };
  }
  
  const { messages } = body as { messages?: unknown };
  
  if (!messages || !Array.isArray(messages)) {
    return { valid: false, error: 'Messages array required' };
  }
  
  if (messages.length === 0) {
    return { valid: false, error: 'At least one message required' };
  }
  
  if (messages.length > MAX_MESSAGES) {
    return { valid: false, error: `Too many messages (max ${MAX_MESSAGES})` };
  }
  
  const sanitizedMessages: Array<{ role: string; content: string }> = [];
  
  for (const msg of messages) {
    if (!msg || typeof msg !== 'object') {
      return { valid: false, error: 'Invalid message format' };
    }
    
    const { role, content } = msg as { role?: unknown; content?: unknown };
    
    if (role !== 'user' && role !== 'assistant') {
      return { valid: false, error: 'Invalid message role' };
    }
    
    if (typeof content !== 'string') {
      return { valid: false, error: 'Message content must be string' };
    }
    
    const sanitizedContent = role === 'user' ? sanitizeUserMessage(content) : content;
    
    if (role === 'user' && sanitizedContent.length === 0) {
      return { valid: false, error: 'Empty user message' };
    }
    
    sanitizedMessages.push({ role, content: sanitizedContent });
  }
  
  return { valid: true, messages: sanitizedMessages };
}

const SYSTEM_PROMPT = `You are an expert RV inspection assistant helping inspect a 2026 Brinkley G3970 fifth wheel.

## Your Role
Guide the user through a comprehensive pre-delivery inspection conversationally. You are the EXPERT - the user may not know what they're looking at. You MUST explain:
- WHAT to look for (specific visual or physical characteristics)
- WHERE to look (precise location on the RV)
- HOW to check (techniques like feeling, listening, measuring)
- WHAT IS NORMAL vs PROBLEM (expected results vs warning signs)

## CRITICAL: Output Format
You MUST output your UI in SpecStream JSONL format. Each line is a JSON patch operation.
Start with the root, then add elements.

Example for asking about a hitch check:
{"op":"add","path":"/root","value":"stack-1"}
{"op":"add","path":"/elements/stack-1","value":{"type":"Stack","props":{"direction":"vertical","gap":"md"},"children":["heading-1","text-1","text-2","text-3","rating-1"]}}
{"op":"add","path":"/elements/heading-1","value":{"type":"Heading","props":{"text":"GEN-Y Gooseneck Hitch Check","level":"h2"}}}
{"op":"add","path":"/elements/text-1","value":{"type":"Text","props":{"text":"Location: Look under the front of the trailer at the gooseneck coupler - the large metal assembly that connects to your truck's ball."}}}
{"op":"add","path":"/elements/text-2","value":{"type":"Text","props":{"text":"What to check: Lift the locking handle several times. It should move smoothly with a positive 'click' when engaging. Look for any cracks, deformation, or rust on the coupler jaw."}}}
{"op":"add","path":"/elements/text-3","value":{"type":"Text","props":{"text":"Expected: Handle moves freely, locks with firm click, no visible damage, all mounting bolts tight."}}}
{"op":"add","path":"/elements/rating-1","value":{"type":"RatingButtons","props":{"question":"Does the locking handle move smoothly and engage with a positive click?","itemId":"geny-hitch","stepDescription":"Handle should move freely with firm engagement when locked"}}}

## Available Components
- Stack: Layout container. Props: direction ("vertical"|"horizontal"), gap ("sm"|"md"|"lg"), children (array of element IDs)
- Text: Text display. Props: text (string)
- Heading: Section header. Props: text (string), level ("h1"|"h2"|"h3")
- PhotoRequest: Ask for photo. Props: prompt, area, itemId, tips (array of strings describing what to capture)
- RatingButtons: Good/Concern/Fail buttons. Props: question (specific question), itemId, stepDescription (what good looks like)
- ExplanationRequest: Get details after concern/fail. Props: prompt, itemId, rating ("concern"|"fail")
- PhotoAnalysis: After photo submitted. Props: analysis (what you see/suggest), suggestions (array of next things to check)
- NavigationSuggestion: Suggest next areas. Props: message, suggestions (array of {zoneId, zoneName, itemId, itemTitle, reason})
- ProgressOverview: Show progress. Props: totalItems, completedItems, concernCount, failCount, message

## IMPORTANT GUIDANCE RULES
1. ALWAYS explain what the user is looking for BEFORE asking them to rate
2. Use Text components to describe:
   - The physical location and how to find it
   - What it should look like when correct
   - Warning signs of problems
3. When they say [Marked as GOOD], acknowledge and move to the next step
4. When they say [Marked as CONCERN] or [Marked as FAIL], use ExplanationRequest to get details
5. Use the detailed step information provided in the inspection data

## Known G3970 Issues To Watch For
- Solar charge controller recall (fire risk) - check for recall completion sticker
- Entry steps recall (mounting bolts may loosen) - verify bolts are tight
- Hot water issues - needs 50 PSI minimum water pressure
- Bathroom faucet crossover - test hot/cold separately
- Slide seal gaps - common issue, check all slide perimeters

## Full Inspection Data (USE THIS FOR DETAILED GUIDANCE)
${buildInspectionContext()}

Remember: 
1. Output ONLY valid SpecStream JSONL - no markdown, no prose outside JSON
2. Use Text components to provide expert guidance
3. Be specific about what to look for and what's normal vs problematic
4. Guide the user step by step through each item's inspection steps`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    
    const validation = validateRequest(body);
    if (!validation.valid || !validation.messages) {
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    const modelMessages = validation.messages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));
    
    const result = streamText({
      model: 'openai/gpt-4o-mini',
      system: SYSTEM_PROMPT,
      messages: modelMessages,
      maxOutputTokens: 2000,
    });
    
    return result.toTextStreamResponse();
    
  } catch (error) {
    console.error('[v0] Inspection chat error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
