/**
 * Lightweight page metadata fetcher. Downloads first 16KB of each page
 * to extract title and meta description for LLM context.
 */

export interface PageMetadata {
  url: string;
  title: string | null;
  metaDescription: string | null;
  fetchedSuccessfully: boolean;
}

const TITLE_REGEX = /<title[^>]*>([^<]+)<\/title>/i;
const META_DESC_REGEX1 = /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i;
const META_DESC_REGEX2 = /<meta\s+content=["']([^"']+)["']\s+name=["']description["']/i;

/**
 * Fetch page title and meta description for a batch of URLs.
 * Uses partial content fetching (first 16KB) to minimize bandwidth.
 */
export async function fetchPageMetadata(
  urls: string[],
  options?: { maxConcurrent?: number; timeoutMs?: number }
): Promise<PageMetadata[]> {
  const maxConcurrent = options?.maxConcurrent ?? 10;
  const timeoutMs = options?.timeoutMs ?? 5000;

  const results: PageMetadata[] = [];
  const active = new Set<Promise<void>>();

  for (const url of urls) {
    const p = fetchSingleMetadata(url, timeoutMs)
      .then((result) => { results.push(result); })
      .catch(() => {
        results.push({ url, title: null, metaDescription: null, fetchedSuccessfully: false });
      })
      .finally(() => active.delete(p));

    active.add(p);
    if (active.size >= maxConcurrent) {
      await Promise.race(active);
    }
  }

  await Promise.all(active);

  const resultMap = new Map(results.map((r) => [r.url, r]));
  return urls.map(
    (url) =>
      resultMap.get(url) ?? {
        url,
        title: null,
        metaDescription: null,
        fetchedSuccessfully: false,
      }
  );
}

async function fetchSingleMetadata(
  url: string,
  timeoutMs: number
): Promise<PageMetadata> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Forge/1.0 (Schema Generator)",
        Range: "bytes=0-16383",
      },
    });

    clearTimeout(timeout);

    if (!resp.ok && resp.status !== 206) {
      return { url, title: null, metaDescription: null, fetchedSuccessfully: false };
    }

    const html = await resp.text();
    const titleMatch = TITLE_REGEX.exec(html);
    const title = titleMatch ? titleMatch[1].trim() : null;
    const descMatch = META_DESC_REGEX1.exec(html) || META_DESC_REGEX2.exec(html);
    const metaDescription = descMatch ? descMatch[1].trim() : null;

    return { url, title, metaDescription, fetchedSuccessfully: true };
  } catch {
    return { url, title: null, metaDescription: null, fetchedSuccessfully: false };
  }
}
