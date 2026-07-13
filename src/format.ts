import type {
  CompactCollectionResult,
  CompactImageResult,
  CosmosCollection,
  CosmosElement,
} from "./types.js";

export function stripCaptionTags(text?: string | null): string | null {
  if (!text) return null;
  return text.replace(/<\/?n>/g, "").trim() || null;
}

export function cdnUrl(mediaIdOrUrl?: string | null, width = 1200): string | null {
  if (!mediaIdOrUrl) return null;

  if (mediaIdOrUrl.startsWith("http")) {
    const url = new URL(mediaIdOrUrl);
    url.searchParams.set("format", "webp");
    url.searchParams.set("w", String(width));
    return url.toString();
  }

  return `https://cdn.cosmos.so/${mediaIdOrUrl}?format=webp&w=${width}`;
}

export function compactElement(element: CosmosElement): CompactImageResult | null {
  const media = element.media;
  const imageUrl = cdnUrl(media?.url ?? media?.mediaId, 1200);
  if (!imageUrl) return null;

  return {
    id: element.id,
    media_id: media?.mediaId ?? null,
    caption: stripCaptionTags(element.generatedCaption?.text),
    image_url: imageUrl,
    thumbnail_url: cdnUrl(media?.url ?? media?.mediaId, 400) ?? imageUrl,
    width: media?.width ?? null,
    height: media?.height ?? null,
    share_url: element.shareUrl ?? `https://www.cosmos.so/e/${element.id}`,
    source_url: element.source?.url ?? null,
    owner: element.owner?.username ?? null,
    ai_generated: media?.aiGenerated ?? false,
    nsfw: media?.notSafeForWorkStatus ?? null,
  };
}

export function compactCollection(collection: CosmosCollection): CompactCollectionResult {
  const slug = collection.slug;
  const owner = collection.owner?.username;

  return {
    id: collection.id,
    name: collection.name,
    slug,
    url: owner
      ? `https://www.cosmos.so/${owner}/${slug}`
      : `https://www.cosmos.so/search/collections/${encodeURIComponent(collection.name)}`,
    cover_url: cdnUrl(collection.cover?.url, 600),
    owner: owner ?? null,
    element_count: collection.numberOfElements ?? 0,
    followers: collection.followersCount ?? 0,
  };
}

export function formatSearchImagesResult(payload: {
  query: string;
  total_count: number;
  next_page_cursor: string | null;
  results: CompactImageResult[];
}): string {
  return JSON.stringify(payload, null, 2);
}

export function formatSearchCollectionsResult(payload: {
  query: string;
  total_count: number;
  next_page_cursor: string | null;
  results: CompactCollectionResult[];
}): string {
  return JSON.stringify(payload, null, 2);
}

export function formatElementResult(result: CompactImageResult): string {
  return JSON.stringify(result, null, 2);
}
