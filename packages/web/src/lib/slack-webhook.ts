/**
 * Slack webhook sender for job completion notifications and feedback reports.
 */

import type { JobMeta } from "@forge/engine";

/**
 * Send a job completion notification to Slack.
 */
export async function sendCompletionNotification(
  jobId: string,
  meta: JobMeta,
  webhookUrl: string
): Promise<void> {
  const elapsed = meta.completedAt && meta.startedAt
    ? formatElapsed(new Date(meta.completedAt).getTime() - new Date(meta.startedAt).getTime())
    : "unknown";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  const text = [
    "*Forge Job Complete*",
    `Domain: ${meta.domain}`,
    `Pages processed: ${meta.progress.actionableUrls.toLocaleString()}`,
    `Valid schema: ${meta.progress.validCount} | Warnings: ${meta.progress.warningCount} | Errors: ${meta.progress.errorCount}`,
    `Time elapsed: ${elapsed}`,
    `Review: ${appUrl}/jobs/${jobId}`,
  ].join("\n");

  await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

/**
 * Send a feedback report to the #forge-feedback channel.
 */
export async function sendFeedbackReport(
  report: {
    jobId: string;
    url: string;
    issueType: string;
    notes: string;
    generatedSchema: Record<string, unknown>;
  },
  webhookUrl: string
): Promise<void> {
  const text = [
    "*Forge Feedback Report*",
    `Job: ${report.jobId}`,
    `URL: ${report.url}`,
    `Issue: ${report.issueType}`,
    `Notes: ${report.notes}`,
    "```",
    JSON.stringify(report.generatedSchema, null, 2).slice(0, 2000),
    "```",
  ].join("\n");

  await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}
