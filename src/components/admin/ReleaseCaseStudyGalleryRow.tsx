"use client";

import { useForm, useFormFields } from "@payloadcms/ui";
import type { FormState } from "payload";
import { useEffect, useRef } from "react";

const COMPLETE_FIELDS = ["image", "alt"] as const;
const COLUMN_FIELDS = ["left", "left.image", "left.alt", "right", "right.image", "right.alt"] as const;

/**
 * Opens a new gallery row immediately, then shows Complete media or the two
 * columns from that row's layout. File ids and alt text are left untouched.
 */
export function ReleaseCaseStudyGalleryRow() {
  const { dispatchFields, getFields } = useForm();
  const signature = useFormFields(([fields]) => gallerySignature(fields));
  const prevStateRef = useRef<FormState>({});
  const appliedLayout = useRef(new Map<string, "full" | "split">());
  const handledSignature = useRef("");

  useEffect(() => {
    if (signature === handledSignature.current) return;
    handledSignature.current = signature;
    const fields = getFields();
    const rows = fields.gallery?.rows;
    if (!rows?.length) return;

    const serverState: FormState = {};
    let changed = false;

    rows.forEach((row, index) => {
      const raw = fields[`gallery.${index}.layout`]?.value;
      const hasLayout = raw != null && raw !== "";
      const layout: "full" | "split" = raw === "split" ? "split" : "full";
      const previous = appliedLayout.current.get(row.id);

      if (!row.isLoading && previous === undefined) {
        appliedLayout.current.set(row.id, layout);
        return;
      }
      if (previous === layout && !row.isLoading) return;

      appliedLayout.current.set(row.id, layout);
      changed = true;

      if (row.isLoading) {
        serverState.gallery = {
          rows: rows.map((item) => (item.isLoading ? { ...item, isLoading: false } : item)),
        };
      }
      if (!hasLayout) {
        serverState[`gallery.${index}.layout`] = {
          addedByServer: true,
          initialValue: "full",
          valid: true,
          value: "full",
        };
      }

      const split = layout === "split";
      for (const name of COMPLETE_FIELDS) {
        serverState[`gallery.${index}.${name}`] = visibilityEntry(fields, `gallery.${index}.${name}`, !split);
      }
      for (const name of COLUMN_FIELDS) {
        serverState[`gallery.${index}.${name}`] = visibilityEntry(fields, `gallery.${index}.${name}`, split);
      }
    });

    if (!changed) return;
    dispatchFields({
      type: "MERGE_SERVER_STATE",
      prevStateRef,
      serverState,
    });
  }, [signature, dispatchFields, getFields]);

  return null;
}

function visibilityEntry(fields: FormState, path: string, show: boolean): FormState[string] {
  return {
    ...(path in fields ? {} : { addedByServer: true as const }),
    passesCondition: show,
  };
}

function gallerySignature(fields: FormState): string {
  const rows = fields.gallery?.rows;
  if (!rows?.length) return "";
  return rows
    .map((row, index) => {
      const layout = fields[`gallery.${index}.layout`]?.value;
      return `${row.id}:${row.isLoading ? 1 : 0}:${layout === "split" ? "split" : layout ? "full" : ""}`;
    })
    .join(",");
}
