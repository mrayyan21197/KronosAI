export function scrubPiiFromResumeText(text: string): string {
  return text
    .replace(/\b(?:full\s+)?name\s*:\s*[^\n]+/gi, '[NAME_REDACTED]')
    .replace(/\b(?:candidate\s+)?name\s*:\s*[^\n]+/gi, '[NAME_REDACTED]')
    .replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      '[EMAIL_REDACTED]',
    )
    .replace(
      /\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{2,4}\)?[-.\s]?)?\d{3,4}[-.\s]?\d{3,4}\b/g,
      '[PHONE_REDACTED]',
    )
    .replace(
      /\b(?:\d{1,5}\s+(?:[A-Za-z0-9.'-]+\s+){1,6}(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl)\.?)(?:,\s*[A-Za-z\s]+,\s*[A-Z]{2}\s*\d{5}(?:-\d{4})?)?/gi,
      '[ADDRESS_REDACTED]',
    )
    .replace(
      /\b(?:linkedin\.com\/in\/|github\.com\/)[A-Za-z0-9_-]+\b/gi,
      '[PROFILE_URL_REDACTED]',
    );
}
