"use client";

/**
 * Manages schema edit state across the review session.
 * Edits are NOT persisted to Blob — they live in browser state only.
 * Copy and export operations use the edited versions.
 */

import { useReducer, useCallback } from "react";
import type { PageType, GeneratedSchema } from "@forge/engine";

export interface SchemaEdit {
  url: string;
  schemaIndex: number;
  originalJsonLd: Record<string, unknown>;
  currentJsonLd: Record<string, unknown>;
  isModified: boolean;
  reclassifiedTo?: PageType;
}

interface EditorState {
  edits: Map<string, SchemaEdit[]>;
}

type EditorAction =
  | { type: "UPDATE_FIELD"; url: string; schemaIndex: number; path: string; value: string }
  | { type: "UPDATE_JSONLD"; url: string; schemaIndex: number; jsonLd: Record<string, unknown> }
  | { type: "RECLASSIFY"; url: string; newType: PageType; newSchemas: GeneratedSchema[] }
  | { type: "INIT_EDIT"; url: string; schemaIndex: number; jsonLd: Record<string, unknown> }
  | { type: "RESET_EDIT"; url: string; schemaIndex: number }
  | { type: "RESET_ALL" };

/**
 * Set a value at a dot-notation path in a nested object.
 * Example: setNestedValue(obj, "address.addressLocality", "Phoenix")
 */
function setNestedValue(
  obj: Record<string, unknown>,
  path: string,
  value: string
): Record<string, unknown> {
  const clone = structuredClone(obj);
  const parts = path.split(".");
  let current: Record<string, unknown> = clone;

  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (typeof current[key] !== "object" || current[key] === null) {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }

  current[parts[parts.length - 1]] = value;
  return clone;
}

function ensureEdit(
  edits: Map<string, SchemaEdit[]>,
  url: string,
  schemaIndex: number,
  jsonLd: Record<string, unknown>
): Map<string, SchemaEdit[]> {
  const next = new Map(edits);
  const urlEdits = [...(next.get(url) ?? [])];

  if (!urlEdits[schemaIndex]) {
    urlEdits[schemaIndex] = {
      url,
      schemaIndex,
      originalJsonLd: structuredClone(jsonLd),
      currentJsonLd: structuredClone(jsonLd),
      isModified: false,
    };
  }

  next.set(url, urlEdits);
  return next;
}

function reducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "INIT_EDIT": {
      const edits = ensureEdit(state.edits, action.url, action.schemaIndex, action.jsonLd);
      return { edits };
    }

    case "UPDATE_FIELD": {
      const next = new Map(state.edits);
      const urlEdits = [...(next.get(action.url) ?? [])];
      const edit = urlEdits[action.schemaIndex];
      if (!edit) return state;

      const updated = setNestedValue(edit.currentJsonLd, action.path, action.value);
      urlEdits[action.schemaIndex] = {
        ...edit,
        currentJsonLd: updated,
        isModified: JSON.stringify(updated) !== JSON.stringify(edit.originalJsonLd),
      };
      next.set(action.url, urlEdits);
      return { edits: next };
    }

    case "UPDATE_JSONLD": {
      const next = new Map(state.edits);
      const urlEdits = [...(next.get(action.url) ?? [])];
      const edit = urlEdits[action.schemaIndex];
      if (!edit) return state;

      urlEdits[action.schemaIndex] = {
        ...edit,
        currentJsonLd: action.jsonLd,
        isModified: JSON.stringify(action.jsonLd) !== JSON.stringify(edit.originalJsonLd),
      };
      next.set(action.url, urlEdits);
      return { edits: next };
    }

    case "RECLASSIFY": {
      const next = new Map(state.edits);
      const newEdits = action.newSchemas.map((schema, i) => ({
        url: action.url,
        schemaIndex: i,
        originalJsonLd: structuredClone(schema.jsonLd),
        currentJsonLd: structuredClone(schema.jsonLd),
        isModified: false,
        reclassifiedTo: action.newType,
      }));
      next.set(action.url, newEdits);
      return { edits: next };
    }

    case "RESET_EDIT": {
      const next = new Map(state.edits);
      const urlEdits = [...(next.get(action.url) ?? [])];
      const edit = urlEdits[action.schemaIndex];
      if (!edit) return state;

      urlEdits[action.schemaIndex] = {
        ...edit,
        currentJsonLd: structuredClone(edit.originalJsonLd),
        isModified: false,
      };
      next.set(action.url, urlEdits);
      return { edits: next };
    }

    case "RESET_ALL":
      return { edits: new Map() };

    default:
      return state;
  }
}

export interface UseSchemaEditorReturn {
  edits: Map<string, SchemaEdit[]>;
  getEdit: (url: string, schemaIndex: number) => SchemaEdit | undefined;
  initEdit: (url: string, schemaIndex: number, jsonLd: Record<string, unknown>) => void;
  updateField: (url: string, schemaIndex: number, path: string, value: string) => void;
  updateJsonLd: (url: string, schemaIndex: number, jsonLd: Record<string, unknown>) => void;
  reclassify: (url: string, newType: PageType, newSchemas: GeneratedSchema[]) => void;
  hasEdits: () => boolean;
  getModifiedCount: () => number;
  resetEdit: (url: string, schemaIndex: number) => void;
  resetAllEdits: () => void;
  getExportableSchema: (url: string, schemaIndex: number) => Record<string, unknown> | undefined;
}

/** Manage schema edits in local state for the review session. */
export function useSchemaEditor(): UseSchemaEditorReturn {
  const [state, dispatch] = useReducer(reducer, { edits: new Map() });

  const getEdit = useCallback(
    (url: string, schemaIndex: number) => state.edits.get(url)?.[schemaIndex],
    [state.edits]
  );

  const initEdit = useCallback(
    (url: string, schemaIndex: number, jsonLd: Record<string, unknown>) =>
      dispatch({ type: "INIT_EDIT", url, schemaIndex, jsonLd }),
    []
  );

  const updateField = useCallback(
    (url: string, schemaIndex: number, path: string, value: string) =>
      dispatch({ type: "UPDATE_FIELD", url, schemaIndex, path, value }),
    []
  );

  const updateJsonLd = useCallback(
    (url: string, schemaIndex: number, jsonLd: Record<string, unknown>) =>
      dispatch({ type: "UPDATE_JSONLD", url, schemaIndex, jsonLd }),
    []
  );

  const reclassify = useCallback(
    (url: string, newType: PageType, newSchemas: GeneratedSchema[]) =>
      dispatch({ type: "RECLASSIFY", url, newType, newSchemas }),
    []
  );

  const hasEdits = useCallback(() => {
    for (const urlEdits of state.edits.values()) {
      if (urlEdits.some((e: SchemaEdit | undefined) => e?.isModified)) return true;
    }
    return false;
  }, [state.edits]);

  const getModifiedCount = useCallback(() => {
    let count = 0;
    for (const urlEdits of state.edits.values()) {
      count += urlEdits.filter((e: SchemaEdit | undefined) => e?.isModified).length;
    }
    return count;
  }, [state.edits]);

  const resetEdit = useCallback(
    (url: string, schemaIndex: number) =>
      dispatch({ type: "RESET_EDIT", url, schemaIndex }),
    []
  );

  const resetAllEdits = useCallback(() => dispatch({ type: "RESET_ALL" }), []);

  const getExportableSchema = useCallback(
    (url: string, schemaIndex: number) => {
      const edit = state.edits.get(url)?.[schemaIndex];
      if (!edit) return undefined;
      return edit.isModified ? edit.currentJsonLd : edit.originalJsonLd;
    },
    [state.edits]
  );

  return {
    edits: state.edits,
    getEdit,
    initEdit,
    updateField,
    updateJsonLd,
    reclassify,
    hasEdits,
    getModifiedCount,
    resetEdit,
    resetAllEdits,
    getExportableSchema,
  };
}
