import type { ListingDraft, MarketplaceKind } from "./types/index.js";

/**
 * Run the marketplace's 3-step publish sequence:
 *
 *   1. POST /marketplace/listings        — create draft
 *   2. POST /marketplace/listings/:id/versions — upload version + payload
 *   3. POST /marketplace/listings/:id/submit   — flip to pending_review
 *
 * Auth: pass the marketplace JWT (obtained by signing in to the
 * marketplace web app with GitHub — copy from devtools localStorage,
 * or grab via the SDK's `getToken()` helper after a `loginInBrowser()`).
 * In CI, set MARKETPLACE_TOKEN as an env var and pass it through.
 *
 * Errors come back as `PublishError` with the HTTP status + the
 * server's `message` so failures are diagnosable from a log line.
 */
export interface PublishOptions {
  /** Base URL of the marketplace API, e.g. https://anchora-api.enclaw.com */
  marketplaceUrl: string;
  /** Marketplace JWT (the `mp_token` localStorage value after GH OAuth). */
  token: string;
  /** Optional fetch override — pass a custom fetch for non-browser runtimes. */
  fetchImpl?: typeof fetch;
}

export class PublishError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly step: "listing" | "version" | "submit",
  ) {
    super(message);
    this.name = "PublishError";
  }
}

export async function publish<K extends MarketplaceKind>(
  draft: ListingDraft<K>,
  opts: PublishOptions,
): Promise<{ listingId: string; versionId: string }> {
  const fetchImpl: typeof fetch = opts.fetchImpl ?? (typeof fetch !== "undefined" ? fetch : (undefined as never));
  if (!fetchImpl) throw new Error("No fetch implementation available — pass opts.fetchImpl in non-browser runtimes");
  const base = opts.marketplaceUrl.replace(/\/$/, "");
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${opts.token}`,
  };

  // 1. Create listing
  const listingRes = await fetchImpl(`${base}/api/marketplace/listings`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      kind: draft.kind,
      slug: draft.slug,
      title: draft.title,
      summary: draft.summary,
      readmeMd: draft.readmeMd,
      iconUrl: draft.iconUrl,
      tags: draft.tags ?? [],
    }),
  });
  if (!listingRes.ok) {
    throw new PublishError(await readError(listingRes), listingRes.status, "listing");
  }
  const listing = (await listingRes.json()) as { id: string };

  // 2. Upload version
  const versionRes = await fetchImpl(`${base}/api/marketplace/listings/${listing.id}/versions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      version: draft.version,
      changelogMd: draft.changelogMd ?? "Initial release",
      payload: draft.payload,
    }),
  });
  if (!versionRes.ok) {
    throw new PublishError(await readError(versionRes), versionRes.status, "version");
  }
  const version = (await versionRes.json()) as { id: string };

  // 3. Submit for review
  const submitRes = await fetchImpl(`${base}/api/marketplace/listings/${listing.id}/submit`, {
    method: "POST",
    headers,
  });
  if (!submitRes.ok) {
    throw new PublishError(await readError(submitRes), submitRes.status, "submit");
  }

  return { listingId: listing.id, versionId: version.id };
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string };
    return body.message ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}
