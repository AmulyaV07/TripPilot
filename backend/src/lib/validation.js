// Formats Zod issues into one readable message.
export function formatIssues(error) {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
    .join("; ");
}
