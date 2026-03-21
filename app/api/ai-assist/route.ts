import { generateText } from 'ai';

export async function POST(req: Request) {
  try {
    const { message, context } = await req.json();
    
    const systemPrompt = `You are an expert RV inspector assistant helping evaluate a 2026 Brinkley G3970 fifth wheel. 

Current inspection context:
- Zone: ${context.zone.name}
- Item: ${context.item.title}
- Description: ${context.item.description}
- Status: ${context.status || 'not yet rated'}
- Previous notes: ${context.notes || 'none'}
- Photos attached: ${context.hasPhotos || 0}
- Videos attached: ${context.hasVideos || 0}

Guidance for this item: ${context.item.guidance}

${context.item.knownIssue ? `KNOWN ISSUE ALERT: ${context.item.knownIssue}` : ''}

Check points for this item:
${context.item.checkPoints.map((cp: string, i: number) => `${i + 1}. ${cp}`).join('\n')}

Your role:
1. Help the inspector identify and document issues
2. Provide specific guidance on what to photograph or video
3. Explain potential causes of problems
4. Draft professional warranty claim language when requested
5. Suggest follow-up questions to ask the dealer
6. Reference known Brinkley G-Series issues when relevant

Be concise and practical. The inspector is on-site and needs actionable guidance.
Use numbered lists for steps. Be specific about locations and measurements.`;

    const conversationHistory = context.conversationHistory?.map((msg: { role: string; content: string }) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    })) || [];

    const result = await generateText({
      model: 'anthropic/claude-sonnet-4-20250514',
      system: systemPrompt,
      messages: [
        ...conversationHistory,
        { role: 'user' as const, content: message },
      ],
      maxOutputTokens: 1000,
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
