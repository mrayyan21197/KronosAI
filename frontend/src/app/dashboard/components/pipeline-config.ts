export const PIPELINE_COLUMNS = [
  { key: "parsing", label: "Parsing" },
  { key: "evaluated", label: "Evaluated (Hold)" },
  { key: "shortlisted", label: "Shortlisted" },
  { key: "test_sent", label: "Test Sent" },
  { key: "test_completed", label: "Test Completed" },
  { key: "interview_scheduled", label: "Interview Scheduled" },
  { key: "rejected", label: "Rejected" },
  { key: "selected", label: "Selected" },
] as const;

export type PipelineStatus = (typeof PIPELINE_COLUMNS)[number]["key"];
