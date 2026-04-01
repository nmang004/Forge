/**
 * Smoke test for the job orchestration pipeline.
 *
 * Usage:
 *   npx tsx packages/web/scripts/smoke-test.ts [base-url] [domain]
 *
 * Defaults:
 *   base-url: http://localhost:3000
 *   domain: https://www.homeshieldpestcontrol.com/sitemap.xml
 *
 * Prerequisites:
 *   - BLOB_READ_WRITE_TOKEN set in packages/web/.env.local
 *   - Next.js dev server running (turbo dev --filter=@forge/web)
 */

const baseUrl = process.argv[2] || "http://localhost:3000";
const domain = process.argv[3] || "https://www.homeshieldpestcontrol.com/sitemap.xml";

async function main() {
  console.log(`\n=== Forge Smoke Test ===`);
  console.log(`Base URL: ${baseUrl}`);
  console.log(`Domain: ${domain}\n`);

  // Step 1: Create job
  console.log("1. Creating job...");
  const createRes = await fetch(`${baseUrl}/api/jobs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domain, vertical: "home_services" }),
  });

  if (!createRes.ok) {
    console.error("  FAILED:", await createRes.text());
    process.exit(1);
  }

  const { jobId, status, createdAt } = await createRes.json();
  console.log(`  Job created: ${jobId}`);
  console.log(`  Status: ${status}`);
  console.log(`  Created: ${createdAt}\n`);

  // Step 2: Poll status
  console.log("2. Polling status...");
  const startTime = Date.now();
  const maxWaitMs = 120_000;
  let lastPhase = "";

  while (Date.now() - startTime < maxWaitMs) {
    const statusRes = await fetch(`${baseUrl}/api/jobs/${jobId}/status`);
    if (!statusRes.ok) {
      console.error("  Status poll failed:", statusRes.status);
      process.exit(1);
    }

    const statusData = await statusRes.json();

    if (statusData.phase !== lastPhase) {
      lastPhase = statusData.phase;
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(`  [${elapsed}s] Phase: ${statusData.phase}`);

      if (statusData.filteringSummary) {
        const fs = statusData.filteringSummary;
        console.log(`    Total found: ${fs.totalFound}`);
        console.log(`    Excluded: ${fs.totalFound - fs.actionable}`);
        console.log(`    Actionable: ${fs.actionable}`);
      }

      if (statusData.progress.classifiedCount > 0) {
        console.log(`    Classified: ${statusData.progress.classifiedCount}`);
      }
    }

    if (statusData.phase === "complete") {
      console.log(`\n  Job completed in ${((Date.now() - startTime) / 1000).toFixed(1)}s\n`);
      break;
    }

    if (statusData.phase === "failed") {
      console.error(`\n  Job FAILED: ${statusData.error}\n`);
      process.exit(1);
    }

    await new Promise((r) => setTimeout(r, 2000));
  }

  if (lastPhase !== "complete") {
    console.error("  Timed out waiting for job completion");
    process.exit(1);
  }

  // Step 3: Fetch classifications
  console.log("3. Fetching classifications...");
  const classRes = await fetch(`${baseUrl}/api/jobs/${jobId}/classified`);
  if (!classRes.ok) {
    console.error("  Failed to fetch classifications:", classRes.status);
    process.exit(1);
  }

  const { classifications, vertical } = await classRes.json();
  console.log(`  Vertical: ${vertical}`);
  console.log(`  Total classifications: ${classifications.length}`);

  // Count by type
  const byType: Record<string, number> = {};
  for (const c of classifications) {
    byType[c.pageType] = (byType[c.pageType] || 0) + 1;
  }

  console.log("\n  By type:");
  for (const [type, count] of Object.entries(byType).sort(
    (a, b) => b[1] - a[1]
  )) {
    console.log(`    ${type}: ${count}`);
  }

  // Confidence distribution
  let high = 0, medium = 0, low = 0, unclassified = 0;
  for (const c of classifications) {
    if (c.pageType === "unclassified") unclassified++;
    else if (c.confidence >= 0.8) high++;
    else if (c.confidence >= 0.5) medium++;
    else low++;
  }

  console.log("\n  Confidence distribution:");
  console.log(`    High (>=0.8): ${high}`);
  console.log(`    Medium (0.5-0.8): ${medium}`);
  console.log(`    Low (<0.5): ${low}`);
  console.log(`    Unclassified: ${unclassified}`);

  console.log("\n=== Smoke Test PASSED ===\n");
}

main().catch((err) => {
  console.error("Smoke test crashed:", err);
  process.exit(1);
});
