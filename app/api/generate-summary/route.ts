import { generateText } from 'ai';

interface IssueData {
  item: string;
  zone: string;
  status: 'concern' | 'fail';
  notes: string;
}

interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
  itemTitle?: string;
}

export async function POST(req: Request) {
  try {
    const { 
      inspectorName, 
      dealershipName, 
      startedAt,
      completedAt,
      totalChecked,
      concerns,
      failures,
      issues,
      aiHistory 
    } = await req.json();
    
    const startDate = startedAt ? new Date(startedAt).toLocaleDateString() : 'Unknown';
    const duration = startedAt && completedAt 
      ? `${Math.round((completedAt - startedAt) / (1000 * 60))} minutes`
      : 'Ongoing';

    const issuesList = issues.map((issue: IssueData, idx: number) => 
      `${idx + 1}. [${issue.status.toUpperCase()}] ${issue.zone} - ${issue.item}${issue.notes ? `\n   Notes: ${issue.notes}` : ''}`
    ).join('\n\n');

    // Extract relevant AI conversation context
    const aiContext = aiHistory && aiHistory.length > 0
      ? aiHistory
          .filter((msg: AiMessage) => msg.role === 'assistant')
          .slice(-10)
          .map((msg: AiMessage) => `[${msg.itemTitle || 'General'}]: ${msg.content.slice(0, 500)}`)
          .join('\n\n')
      : '';

    const prompt = `Generate a professional summary for an RV pre-delivery inspection. This will be shared with the dealership (${dealershipName}) for resolution.

## INSPECTION DETAILS
- Unit: 2026 Brinkley G3970 Fifth Wheel
- Inspector: ${inspectorName}
- Dealership: ${dealershipName}
- Date: ${startDate}
- Duration: ${duration}
- Items Inspected: ${totalChecked}
- Concerns: ${concerns}
- Failures: ${failures}

## ISSUES IDENTIFIED
${issuesList}

${aiContext ? `## AI ASSISTANT NOTES\nThe following guidance was provided during the inspection:\n${aiContext}` : ''}

## INSTRUCTIONS
Write a professional, concise summary that:
1. States the inspection purpose and date
2. Lists each issue with location and description
3. Differentiates between concerns (monitor) and failures (require repair)
4. Requests resolution timeline
5. References Brinkley warranty as applicable

Keep tone professional and factual. Use markdown formatting with headers and bullet points.`;

    const result = await generateText({
      model: 'anthropic/claude-sonnet-4-20250514',
      prompt,
      maxOutputTokens: 1500,
    });

    return Response.json({ summary: result.text });
  } catch (error) {
    console.error('Generate summary error:', error);
    return Response.json(
      { error: 'Failed to generate summary' },
      { status: 500 }
    );
  }
}
