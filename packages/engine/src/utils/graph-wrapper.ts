/**
 * Wrap multiple schema entities in a @graph array with @context.
 * Used at export/copy time to combine all entities for a page.
 */
export function wrapInGraph(entities: Record<string, unknown>[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": entities,
  };
}

/**
 * Wrap a single entity with @context for standalone display.
 * Used when copying a single entity tab.
 */
export function wrapSingleEntity(entity: Record<string, unknown>): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    ...entity,
  };
}
