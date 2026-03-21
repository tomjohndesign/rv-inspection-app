import { generateText } from 'ai';

interface IssueData {
  item: string;
  zone: string;
  status: 'concern' | 'fail';
  notes: string;
}

export async function POST(req: Request) {
  try {
    const { 
      inspectorName, 
      dealershipName, 
      vin,
      startedAt,
      completedAt,
      totalChecked,
      concerns,
      failures,
      issues 
    } = await req.json();
    
    const startDate = startedAt ? new Date(startedAt).toLocaleDateString() : 'Unknown';
    const duration = startedAt && completedAt 
      ? `${Math.round((completedAt - startedAt) / (1000 * 60))} minutes`
      : 'Ongoing';

    const issuesList = issues.map((issue: IssueData, idx: number) => 
      `${idx + 1}. [${issue.status.toUpperCase()}] ${issue.zone} - ${issue.item}${issue.notes ? `\n   Notes: ${issue.notes}` : ''}`
    ).join('\n\n');

    const prompt = `Generate a professional, dealer-ready summary letter for an RV inspection. This will be shared with the dealership and potentially Brinkley RV for warranty claims.

INSPECTION DETAILS:
- Unit: 2026 Brinkley G3970 Fifth Wheel
- VIN: ${vin || 'Not provided'}
- Inspector: ${inspectorName}
- Dealership: ${dealershipName || 'Not specified'}
- Date: ${startDate}
- Duration: ${duration}
- Items Inspected: ${totalChecked}
- Concerns Found: ${concerns}
- Failures Found: ${failures}

ISSUES IDENTIFIED:
${issuesList}

Please generate a professional summary that:
1. Opens with a formal greeting and inspection overview
2. Lists each issue clearly with:
   - Location/system affected
   - Nature of the issue
   - Severity (concern vs failure)
   - Any notes from the inspector
3. Provides recommended actions for the dealer
4. Includes a closing that references warranty expectations
5. Maintains a professional but firm tone appropriate for warranty documentation

Format the output as plain text ready to be copied and shared. Do not use markdown formatting.`;

    const result = await generateText({
      model: 'anthropic/claude-sonnet-4-20250514',
      prompt,
      maxOutputTokens: 2000,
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
