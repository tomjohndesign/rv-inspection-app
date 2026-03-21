import { generateText } from 'ai';

interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
  itemId?: string;
  itemTitle?: string;
}

export async function POST(req: Request) {
  try {
    const { message, context } = await req.json();
    
    const systemPrompt = `You are an expert RV inspector assistant helping evaluate a 2026 Brinkley G3970 fifth wheel for Tom Johnson at ANL RV Sales.

## Current Inspection Item
- Zone: ${context.zone.name}
- Item: ${context.item.title}
- Description: ${context.item.description}
- Status: ${context.status || 'not yet rated'}
- Notes: ${context.notes || 'none'}
- Photos: ${context.hasPhotos || 0}
- Videos: ${context.hasVideos || 0}

## Inspection Checkpoints
${(context.item.checkPoints || []).map((checkpoint: string, i: number) => 
  `${i + 1}. ${checkpoint}`
).join('\n')}

${context.item.knownIssue ? `## Known Issue Alert\n${context.item.knownIssue}` : ''}

${context.item.manufacturerNote ? `## Manufacturer Note\n${context.item.manufacturerNote}` : ''}

## Your Role
- Help identify and document issues
- Advise what to photograph or video
- Explain potential causes
- Draft warranty claim language when asked
- Reference known Brinkley G-Series issues
- Be concise and actionable

Use markdown formatting:
- **Bold** for emphasis
- Numbered lists for steps
- Bullet points for options`;

    // Convert global history to messages, including context switches
    const conversationHistory: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    let lastItemId: string | undefined;
    
    for (const msg of (context.conversationHistory as AiMessage[]) || []) {
      // Add context switch note when moving between items
      if (msg.itemId && msg.itemId !== lastItemId && msg.role === 'user') {
        conversationHistory.push({
          role: 'user',
          content: `[Context: Now inspecting "${msg.itemTitle}"]\n\n${msg.content}`,
        });
        lastItemId = msg.itemId;
      } else {
        conversationHistory.push({
          role: msg.role,
          content: msg.content,
        });
      }
    }

    const result = await generateText({
      model: 'anthropic/claude-sonnet-4-20250514',
      system: systemPrompt,
      messages: [
        ...conversationHistory,
        { role: 'user' as const, content: message },
      ],
      maxOutputTokens: 800,
    });

    return Response.json({ response: result.text });
  } catch (error) {
    console.error('AI assist error:', error);
    return Response.json(
      { error: 'Failed to get AI response' },
      { status: 500 }
    );
  }
}
