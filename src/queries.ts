const ELEMENT_FRAGMENTS = /* GraphQL */ `
  fragment ElementSource on ElementSource {
    url
    author {
      username
      fullName
      profileUrl
    }
  }

  fragment ElementMedia on Media {
    mediaId
    url
    width
    height
    notSafeForWorkStatus
    aiGenerated
    __typename
    ... on StaticImage {
      blurHash
    }
    ... on AnimatedImage {
      blurHash
      video {
        url
        thumbnailUrl
      }
    }
  }

  fragment ElementTile on ElementTile {
    __typename
    id
    createdAt
    shareUrl
    generatedCaption {
      text
    }
    owner {
      username
      isVerifiedProfile
    }
    source {
      ...ElementSource
    }
    ... on MediaElementTile {
      media {
        ...ElementMedia
      }
    }
    ... on ProductElementTile {
      media {
        ...ElementMedia
      }
    }
    ... on WebsiteElementTile {
      media {
        ...ElementMedia
      }
    }
  }
`;

const COLLECTION_FRAGMENTS = /* GraphQL */ `
  fragment SearchClusterListItem on Cluster {
    id
    name
    slug
    cover {
      ... on StaticImage {
        url
        blurHash
      }
      ... on AnimatedImage {
        url
        blurHash
      }
    }
    owner {
      username
    }
    numberOfElements
    followersCount
  }
`;

export const SEARCH_ELEMENTS = /* GraphQL */ `
  ${ELEMENT_FRAGMENTS}
  query SearchGlobalElements(
    $searchTerm: String!
    $contentType: ElementContentTypeFilter
    $origin: SearchOrigin
    $pageCursor: String
    $order: ElementOrder
    $color: String
    $pageSize: Int!
  ) {
    searchElements(
      filters: { color: $color, contentType: $contentType }
      order: $order
      searchTerm: $searchTerm
      searchOrigin: $origin
      meta: { pageSize: $pageSize, pageCursor: $pageCursor }
    ) {
      items {
        ...ElementTile
      }
      meta {
        nextPageCursor
        count
      }
    }
  }
`;

export const SEARCH_COLLECTIONS = /* GraphQL */ `
  ${COLLECTION_FRAGMENTS}
  query SearchGlobalClusters(
    $searchTerm: String!
    $pageSize: Int!
    $pageCursor: String
  ) {
    searchClusters(
      searchTerm: $searchTerm
      meta: { pageSize: $pageSize, pageCursor: $pageCursor }
    ) {
      items {
        ...SearchClusterListItem
      }
      meta {
        nextPageCursor
        count
      }
    }
  }
`;

export const GET_ELEMENT = /* GraphQL */ `
  ${ELEMENT_FRAGMENTS}
  query GetElement($elementId: ElementId!) {
    elementView(elementId: $elementId) {
      element {
        ...ElementTile
      }
    }
  }
`;
