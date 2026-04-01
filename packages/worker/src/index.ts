/**
 * Forge extraction worker entry point.
 * Receives a batch of classified URLs, extracts DOM content via HTMLRewriter,
 * and returns results synchronously in the response body.
 */

import type { ClassifiedURL } from "@forge/engine";
import { extractBatch } from "./extractor.js";

export interface Env {
  MAX_CONCURRENT_FETCHES: string;
  FETCH_TIMEOUT_MS: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Method not allowed", { status: 405 });
    }

    const url = new URL(request.url);

    if (url.pathname !== "/extract") {
      return new Response("Not found", { status: 404 });
    }

    let body: {
      urls: ClassifiedURL[];
    };

    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const { urls } = body;

    if (!urls?.length) {
      return Response.json({ error: "Missing required field: urls" }, { status: 400 });
    }

    const maxConcurrent = parseInt(env.MAX_CONCURRENT_FETCHES) || 5;
    const fetchTimeoutMs = parseInt(env.FETCH_TIMEOUT_MS) || 5000;

    console.log(`[worker] Extracting ${urls.length} URLs (${maxConcurrent} concurrent, ${fetchTimeoutMs}ms timeout)`);

    const results = await extractBatch(urls, { maxConcurrent, fetchTimeoutMs });

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.length - successCount;
    console.log(`[worker] Done: ${successCount} success, ${failCount} failed`);

    return Response.json({ results });
  },
};
