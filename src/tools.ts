import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { CosmosClient, parseElementId } from "./cosmos-client.js";
import {
  compactCollection,
  compactElement,
  formatElementResult,
  formatSearchCollectionsResult,
  formatSearchImagesResult,
} from "./format.js";
import type { ContentTypeFilter, ElementOrder } from "./types.js";

const client = new CosmosClient();

export const TOOLS: Tool[] = [
  {
    name: "search_images",
    description:
      "Search cosmos.so for images and visual elements. Returns direct CDN image URLs, captions, and metadata without loading web pages. Fast structured results for mood boards, design research, and visual inspiration.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description:
            "Search term, e.g. 'brutalist architecture', 'editorial typography', 'earth tones'",
        },
        content_type: {
          type: "string",
          enum: ["IMAGE", "VIDEO", "LINK", "NOTE", "PRODUCT"],
          description: "Filter by element type. Defaults to IMAGE.",
        },
        order: {
          type: "string",
          enum: ["RELEVANT", "LATEST", "OLDEST", "POPULAR", "RANDOM"],
          description: "Sort order. Defaults to RELEVANT.",
        },
        color: {
          type: "string",
          description:
            "Filter by dominant color as hex without #, e.g. 'FF0000' for red.",
        },
        limit: {
          type: "number",
          description: "Results per page (1-40). Defaults to 20.",
        },
        page_cursor: {
          type: "string",
          description:
            "Pagination cursor from a previous response's next_page_cursor field.",
        },
        exclude_ai: {
          type: "boolean",
          description: "When true, filters out AI-generated images client-side.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "search_collections",
    description:
      "Search cosmos.so curated collections (thematic boards of saved elements). Returns collection names, cover images, element counts, and follower counts.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search term for collection names and topics.",
        },
        limit: {
          type: "number",
          description: "Results per page (1-100). Defaults to 20.",
        },
        page_cursor: {
          type: "string",
          description:
            "Pagination cursor from a previous response's next_page_cursor field.",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_element",
    description:
      "Fetch a single cosmos.so element by ID or share URL. Returns the image URL, caption, source link, and owner.",
    inputSchema: {
      type: "object",
      properties: {
        element_id: {
          type: ["string", "number"],
          description:
            "Element ID (e.g. 2019059012) or cosmos.so URL (e.g. https://www.cosmos.so/e/2019059012).",
        },
      },
      required: ["element_id"],
    },
  },
];

export async function handleToolCall(
  name: string,
  args: Record<string, unknown>,
): Promise<string> {
  switch (name) {
    case "search_images":
      return searchImages(args);
    case "search_collections":
      return searchCollections(args);
    case "get_element":
      return getElement(args);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

async function searchImages(args: Record<string, unknown>): Promise<string> {
  const query = requireString(args.query, "query");

  const data = await client.searchElements({
    query,
    contentType: optionalEnum<ContentTypeFilter>(
      args.content_type,
      ["IMAGE", "VIDEO", "LINK", "NOTE", "PRODUCT"],
      "content_type",
    ),
    order: optionalEnum<ElementOrder>(
      args.order,
      ["RELEVANT", "LATEST", "OLDEST", "POPULAR", "RANDOM"],
      "order",
    ),
    color: optionalString(args.color),
    pageSize: optionalNumber(args.limit),
    pageCursor: optionalString(args.page_cursor),
  });

  const excludeAi = args.exclude_ai === true;

  const results = data.searchElements.items
    .map(compactElement)
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .filter((item) => !excludeAi || !item.ai_generated);

  return formatSearchImagesResult({
    query,
    total_count: data.searchElements.meta.count,
    next_page_cursor: data.searchElements.meta.nextPageCursor,
    results,
  });
}

async function searchCollections(args: Record<string, unknown>): Promise<string> {
  const query = requireString(args.query, "query");

  const data = await client.searchCollections({
    query,
    pageSize: optionalNumber(args.limit),
    pageCursor: optionalString(args.page_cursor),
  });

  const results = data.searchClusters.items.map(compactCollection);

  return formatSearchCollectionsResult({
    query,
    total_count: data.searchClusters.meta.count,
    next_page_cursor: data.searchClusters.meta.nextPageCursor,
    results,
  });
}

async function getElement(args: Record<string, unknown>): Promise<string> {
  const rawId = args.element_id;
  if (rawId === undefined || rawId === null) {
    throw new Error("element_id is required");
  }

  const elementId = parseElementId(
    typeof rawId === "number" ? rawId : String(rawId),
  );

  const data = await client.getElement(elementId);
  const element = data.elementView.element;

  if (!element) {
    throw new Error(`Element ${elementId} not found`);
  }

  const compact = compactElement(element);
  if (!compact) {
    throw new Error(`Element ${elementId} has no displayable media`);
  }

  return formatElementResult(compact);
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${field} is required and must be a non-empty string`);
  }
  return value.trim();
}

function optionalString(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    throw new Error("Expected string value");
  }
  const trimmed = value.trim();
  return trimmed || undefined;
}

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Expected numeric value");
  }
  return value;
}

function optionalEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    throw new Error(`${field} must be one of: ${allowed.join(", ")}`);
  }
  return value as T;
}
