/** Address of a comparison: shareable, and readable by the server. */
export const compareHref = (slugs: string[]) => `/comparer?p=${slugs.join(",")}`;
