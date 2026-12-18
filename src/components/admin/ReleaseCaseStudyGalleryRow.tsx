"use client";

import { useForm, useFormFields } from "@payloadcms/ui";
import type { FormState } from "payload";
import { useEffect, useRef } from "react";

/**
 * A new gallery row stays blank until form-state returns. This opens that
 * row immediately. It only touches rows that are still loading, and only
 * fills layout when that row has no layout yet.
 */
export function ReleaseCaseStudyGalleryRow() {
  const { dispatchFields, getFields } = useForm();
  const pending = useFormFields(([fields]) => loadingGalleryKey(fields));
  const prevStateRef = useRef<FormState>({});
  const released = useRef("");

  useEffect(() => {
    if (!pending || released.current === pending) return;
    const fields = getFields();
    const rows = fields.gallery?.rows;
    if (!rows?.some((row) => row.isLoading)) return;

    released.current = pending;
    const serverState: FormState = {
      gallery: {
        rows: rows.map((row) => (row.isLoading ? { ...row, isLoading: false } : row)),
      },
    };

    rows.forEach((row, index) => {
      if (!row.isLoading) return;
      const layout = fields[`gallery.${index}.layout`]?.value;
      if (layout != null && layout !== "") return;
      serverState[`gallery.${index}.layout`] = {
        addedByServer: true,
        initialValue: "full",
        valid: true,
        value: "full",
      };
    });

    dispatchFields({
      type: "MERGE_SERVER_STATE",
      prevStateRef,
      serverState,
    });
  }, [pending, dispatchFields, getFields]);

  return null;
}

function loadingGalleryKey(fields: FormState): string {
  const rows = fields.gallery?.rows;
  if (!rows?.length) return "";
  return rows
    .map((row, index) => (row.isLoading ? `${row.id}:${layoutEmpty(fields, index)}` : ""))
    .filter(Boolean)
    .join(",");
}

function layoutEmpty(fields: FormState, index: number): "0" | "1" {
  const layout = fields[`gallery.${index}.layout`]?.value;
  return layout == null || layout === "" ? "1" : "0";
}
