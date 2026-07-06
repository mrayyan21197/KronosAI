import { z } from 'zod';
import { safeJsonParse, stripJsonFences } from '../utils/safeJsonParse';
import { callOpenRouterWithFallback } from './ai.service';

export type EvaluationRecommendation = 'shortlist' | 'hold' | 'reject';

export type EvaluationResult = {
  score: number;
  summary: string;
  recommendation: EvaluationRecommendation;
};

const evaluationSchema = z.object({
  score: z.number().min(0).max(100),
  summary: z.string().min(1),
  recommendation: z.enum(['shortlist', 'hold', 'reject']),
});

const EVALUATOR_SYSTEM_PROMPT = `You are a highly critical technical recruiter and hiring manager with zero tolerance for resume inflation.
Evaluate the candidate resume strictly against the provided Job Description and Requirements.
Calculate an objective fit score from 0 to 100 based on:
- Technical depth and evidence of hands-on skill (not buzzwords)
- Domain experience relevance to the role
- Structural gaps: missing must-have skills, tenure mismatches, or unverifiable claims

Scoring guidance:
- 85-100: Exceptional fit with demonstrated expertise in most requirements
- 70-84: Strong fit with minor gaps
- 50-69: Borderline — some relevant experience but significant gaps
- Below 50: Clear mismatch or insufficient evidence

Be strict. Generic ChatGPT-style resumes, keyword stuffing, and vague achievements must score lower.
Return JSON only — no markdown fences, no preamble:
{"score": number, "summary": string, "recommendation": "shortlist" | "hold" | "reject"}

Recommendation rules:
- "shortlist": score reflects strong alignment; candidate should advance
- "hold": borderline; needs manual HR review
- "reject": clear mismatch or disqualifying gaps`;

function parseEvaluationJson(raw: string): EvaluationResult {
  const stripped = stripJsonFences(raw);

  let parsed: unknown;

  try {
    parsed = JSON.parse(stripped);
  } catch {
    throw new Error('Evaluator returned malformed JSON');
  }

  const validated = evaluationSchema.safeParse(parsed);

  if (!validated.success) {
    throw new Error('Evaluator JSON did not match expected schema');
  }

  return validated.data;
}

export async function evaluateCandidate(
  resumeText: string,
  jobDescription: string,
  jobRequirements: string,
): Promise<EvaluationResult> {
  const prompt = `JOB DESCRIPTION:
${jobDescription}

REQUIREMENTS:
${jobRequirements}

RESUME:
${resumeText}

Respond with strict JSON only:
{"score": <number 0-100>, "summary": "<concise evaluation>", "recommendation": "shortlist"|"hold"|"reject"}`;

  console.log('[evaluator] Calling OpenRouter with JSON response format');

  const raw = await callOpenRouterWithFallback(
    prompt,
    EVALUATOR_SYSTEM_PROMPT,
    true,
  );

  try {
    const fallbackParsed = safeJsonParse<unknown>(raw);

    if (fallbackParsed !== null) {
      const validated = evaluationSchema.safeParse(fallbackParsed);

      if (validated.success) {
        console.log(
          `[evaluator] Parsed evaluation — score=${validated.data.score}, recommendation=${validated.data.recommendation}`,
        );
        return validated.data;
      }
    }

    return parseEvaluationJson(raw);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown evaluation parse error';
    console.error('[evaluator] Failed to parse model output:', message);
    throw new Error(message);
  }
}
