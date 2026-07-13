import {
  GET_ELEMENT,
  SEARCH_COLLECTIONS,
  SEARCH_ELEMENTS,
} from "./queries.js";
import type {
  ContentTypeFilter,
  ElementOrder,
  ElementViewResponse,
  SearchClustersResponse,
  SearchElementsResponse,
  SearchOrigin,
} from "./types.js";

const API_URL = "https://api.cosmos.so/graphql";
const DEFAULT_TIMEOUT_MS = 15_000;

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

export class CosmosClient {
  constructor(private readonly apiUrl = API_URL) {}

  async searchElements(options: {
    query: string;
    contentType?: ContentTypeFilter;
    order?: ElementOrder;
    origin?: SearchOrigin;
    color?: string;
    pageSize?: number;
    pageCursor?: string;
  }): Promise<SearchElementsResponse> {
    const pageSize = clamp(options.pageSize ?? 20, 1, 40);

    return this.request<SearchElementsResponse>("SearchGlobalElements", SEARCH_ELEMENTS, {
      searchTerm: options.query,
      contentType: options.contentType ?? "IMAGE",
      order: options.order ?? "RELEVANT",
      origin: options.origin ?? "CAPTION",
      color: normalizeColor(options.color),
      pageSize,
      pageCursor: options.pageCursor ?? null,
    });
  }

  async searchCollections(options: {
    query: string;
    pageSize?: number;
    pageCursor?: string;
  }): Promise<SearchClustersResponse> {
    const pageSize = clamp(options.pageSize ?? 20, 1, 100);

    return this.request<SearchClustersResponse>(
      "SearchGlobalClusters",
      SEARCH_COLLECTIONS,
      {
        searchTerm: options.query,
        pageSize,
        pageCursor: options.pageCursor ?? null,
      },
    );
  }

  async getElement(elementId: number): Promise<ElementViewResponse> {
    return this.request<ElementViewResponse>("GetElement", GET_ELEMENT, {
      elementId,
    });
  }

  private async request<T>(
    operationName: string,
    query: string,
    variables: Record<string, unknown>,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ operationName, query, variables }),
        signal: controller.signal,
      });

      const payload = (await response.json()) as GraphQLResponse<T>;

      if (payload.errors?.length) {
        throw new Error(
          payload.errors.map((error) => error.message).join("; "),
        );
      }

      if (!response.ok) {
        throw new Error(`Cosmos API HTTP ${response.status}: ${response.statusText}`);
      }

      if (!payload.data) {
        throw new Error("Cosmos API returned no data");
      }

      return payload.data;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("Cosmos API request timed out");
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeColor(color?: string): string | null {
  if (!color) return null;
  const hex = color.trim().replace(/^#/, "");
  return /^[0-9A-Fa-f]{6}$/.test(hex) ? hex.toUpperCase() : null;
}

export function parseElementId(input: string | number): number {
  if (typeof input === "number") {
    if (!Number.isInteger(input) || input <= 0) {
      throw new Error("element_id must be a positive integer");
    }
    return input;
  }

  const trimmed = input.trim();

  const direct = Number(trimmed);
  if (Number.isInteger(direct) && direct > 0) {
    return direct;
  }

  const match = trimmed.match(/cosmos\.so\/e\/(\d+)/i);
  if (match?.[1]) {
    return Number(match[1]);
  }

  throw new Error(
    "Provide element_id as a number or a cosmos.so URL like https://www.cosmos.so/e/123456",
  );
}
