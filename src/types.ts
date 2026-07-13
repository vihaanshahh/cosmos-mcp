export type ElementOrder = "RELEVANT" | "LATEST" | "OLDEST" | "POPULAR" | "RANDOM";

export type ContentTypeFilter =
  | "IMAGE"
  | "VIDEO"
  | "LINK"
  | "NOTE"
  | "PRODUCT";

export type SearchOrigin = "CAPTION" | "VISUAL";

export interface CosmosMedia {
  mediaId?: string;
  url?: string;
  width?: number;
  height?: number;
  notSafeForWorkStatus?: string;
  aiGenerated?: boolean;
  __typename?: string;
  blurHash?: string;
}

export interface CosmosSource {
  url?: string;
  author?: {
    username?: string;
    fullName?: string;
    profileUrl?: string;
  } | null;
}

export interface CosmosElement {
  __typename?: string;
  id: number;
  createdAt?: string;
  shareUrl?: string;
  generatedCaption?: { text?: string } | null;
  owner?: { username?: string; isVerifiedProfile?: boolean };
  source?: CosmosSource | null;
  media?: CosmosMedia | null;
}

export interface CosmosCollection {
  id: number;
  name: string;
  slug: string;
  cover?: { url?: string; blurHash?: string } | null;
  owner?: { username?: string };
  numberOfElements?: number;
  followersCount?: number;
}

export interface SearchElementsResponse {
  searchElements: {
    items: CosmosElement[];
    meta: { nextPageCursor: string | null; count: number };
  };
}

export interface SearchClustersResponse {
  searchClusters: {
    items: CosmosCollection[];
    meta: { nextPageCursor: string | null; count: number };
  };
}

export interface ElementViewResponse {
  elementView: {
    element: CosmosElement | null;
  };
}

export interface CompactImageResult {
  id: number;
  media_id: string | null;
  caption: string | null;
  image_url: string;
  thumbnail_url: string;
  width: number | null;
  height: number | null;
  share_url: string;
  source_url: string | null;
  owner: string | null;
  ai_generated: boolean;
  nsfw: string | null;
}

export interface CompactCollectionResult {
  id: number;
  name: string;
  slug: string;
  url: string;
  cover_url: string | null;
  owner: string | null;
  element_count: number;
  followers: number;
}
