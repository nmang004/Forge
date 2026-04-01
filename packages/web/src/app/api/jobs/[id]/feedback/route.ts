/**
 * POST /api/jobs/{id}/feedback — Submit issue feedback to Slack.
 * Fire-and-forget: Slack webhook failures are logged but not surfaced to the user.
 */

import { NextResponse } from "next/server";
import { readJobMeta } from "@/lib/blob-client";
import { sendFeedbackReport } from "@/lib/slack-webhook";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const body = await request.json().catch(() => null);
  if (!body || !body.url || !body.issueType) {
    return NextResponse.json(
      { error: "Missing required fields: url, issueType" },
      { status: 400 }
    );
  }

  const meta = await readJobMeta(id);
  if (!meta) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const webhookUrl = process.env.SLACK_NOTIFICATION_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await sendFeedbackReport(
        {
          jobId: id,
          url: body.url,
          issueType: body.issueType,
          notes: body.notes ?? "",
          generatedSchema: body.generatedSchema ?? {},
        },
        webhookUrl
      );
    } catch (err) {
      console.error(`[feedback] Slack webhook failed for job ${id}:`, err);
      // Fire-and-forget: don't surface webhook errors to the user
    }
  }

  return NextResponse.json({ success: true });
}
