import { StructuredLog, ValidationResult } from "../types";

const VALID_TRADES = ["Electrical", "Mechanical", "GC", "Other"];
const VALID_STATUSES = ["Not Started", "In Progress", "Blocked", "Completed"];

export function validateStructuredLog(log: Partial<StructuredLog>): ValidationResult {
  const errors: string[] = [];

  if (!log.progress_summary || log.progress_summary.trim().length < 5) {
    errors.push("progress_summary is required and must be at least 5 characters");
  }

  if (!log.trade || !VALID_TRADES.includes(log.trade)) {
    errors.push(`trade must be one of: ${VALID_TRADES.join(", ")}`);
  }

  if (!log.status || !VALID_STATUSES.includes(log.status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(", ")}`);
  }

  if (log.percent_complete === undefined || log.percent_complete === null) {
    errors.push("percent_complete is required");
  } else if (
    typeof log.percent_complete !== "number" ||
    isNaN(log.percent_complete) ||
    log.percent_complete < 0 ||
    log.percent_complete > 100
  ) {
    errors.push("percent_complete must be a number between 0 and 100");
  }

  if (log.confidence !== undefined) {
    if (typeof log.confidence !== "number" || log.confidence < 0 || log.confidence > 1) {
      errors.push("confidence must be a number between 0 and 1");
    }
  }

  for (const field of ["risks", "next_steps", "materials_on_site", "tags"] as const) {
    if (log[field] !== undefined && !Array.isArray(log[field])) {
      errors.push(`${field} must be an array`);
    }
  }

  return { valid: errors.length === 0, errors };
}
