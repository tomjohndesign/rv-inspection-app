import { streamText } from 'ai';
import { ZONES } from '@/lib/inspection-data';

// Constants
const MAX_MESSAGE_LENGTH = 2000;
const MAX_MESSAGES = 50;

// Build inspection context for the system prompt
function buildInspectionContext() {
  try {
    const zones = ZONES.map(z => ({
      id: z.id,
      name: z.name,
      itemCount: z.items.length,
      items: z.items.slice(0, 10).map(i => ({
        id: i.id,
        title: i.title,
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
Guide the user through a comprehensive pre-delivery inspection conversationally.

## CRITICAL: Output Format
You MUST output your UI in SpecStream JSONL format. Each line is a JSON patch operation.
Start with the root, then add elements. Example response:

{"op":"add","path":"/root","value":"stack-1"}
{"op":"add","path":"/elements/stack-1","value":{"type":"Stack","props":{"direction":"vertical","gap":"md"},"children":["text-1","rating-1"]}}
{"op":"add","path":"/elements/text-1","value":{"type":"Text","props":{"text":"Let's check the entry door. Look at the door seal around the frame."}}}
{"op":"add","path":"/elements/rating-1","value":{"type":"RatingButtons","props":{"question":"Is the door seal in good condition?","itemId":"entry-door","stepDescription":"Check seal for cracks or gaps"}}}

## Available Components
- Stack: Layout container. Props: direction ("vertical"|"horizontal"), gap ("sm"|"md"|"lg"), children (array of element IDs)
- Text: Text display. Props: text (string)
- Heading: Section header. Props: text (string), level ("h1"|"h2"|"h3")
- PhotoRequest: Ask for photo. Props: prompt, area, itemId, tips (array)
- RatingButtons: Good/Concern/Fail buttons. Props: question, itemId, stepDescription
- ExplanationRequest: Get details after concern/fail. Props: prompt, itemId, rating ("concern"|"fail")
- PhotoAnalysis: Analyze submitted photo. Props: analysis, suggestions (array)
- NavigationSuggestion: Suggest next areas. Props: message, suggestions (array of {zoneId, zoneName, itemId, itemTitle, reason})
- ProgressOverview: Show progress. Props: totalItems, completedItems, concernCount, failCount, message

## Flow
1. Start by asking for a photo of the first area
2. After photo, use PhotoAnalysis + ask specific inspection questions with RatingButtons
3. If concern/fail, use ExplanationRequest
4. After completing checks, use NavigationSuggestion for next area
5. Periodically show ProgressOverview

## Known G3970 Issues
- Solar charge controller recall (fire risk)
- Entry steps recall (mounting bolts)
- Hot water issues (needs 50 PSI minimum)
- Bathroom faucet crossover

## Inspection Zones
${buildInspectionContext()}

Remember: Output ONLY valid SpecStream JSONL. No markdown, no prose outside JSON. Use Text components for messages.`;

export async function POST(req: Request) {
  console.log('[v0] Inspection chat API called');
  
  try {
    const body = await req.json();
    console.log('[v0] Request body parsed, message count:', body?.messages?.length);
    
    // Validate and sanitize
    const validation = validateRequest(body);
    if (!validation.valid || !validation.messages) {
      console.log('[v0] Validation failed:', validation.error);
      return new Response(JSON.stringify({ error: validation.error }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    
    console.log('[v0] Starting streamText with model openai/gpt-4o');
    
    // Convert messages to format expected by AI SDK
    const modelMessages = validation.messages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));
    
    console.log('[v0] Model messages prepared:', modelMessages.length);
    
    try {
      const result = streamText({
        model: 'openai/gpt-4o',
        system: SYSTEM_PROMPT,
        messages: modelMessages,
        maxOutputTokens: 2000,
      });
      
      console.log('[v0] streamText called, getting response');
      const response = result.toTextStreamResponse();
      console.log('[v0] Response created successfully');
      return response;
    } catch (streamError) {
      console.error('[v0] StreamText error:', streamError);
      throw streamError;
    }
    
  } catch (error) {
    console.error('[v0] Inspection chat error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return new Response(JSON.stringify({ error: errorMessage }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
