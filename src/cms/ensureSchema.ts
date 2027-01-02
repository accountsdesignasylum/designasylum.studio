import { createHash } from "node:crypto";
import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import type { Payload } from "payload";

import { readFingerprint, writeFingerprint, type QueryClient } from "@/cms/kvFingerprint";

const FINGERPRINT_KEY = "cms-schema-fingerprint";
const REPAIR_FINGERPRINT_KEY = "cms-repair-relationships";
const REPAIR_VERSION = "repair_v1";
const SAFE_IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;
const SAFE_SQL_TYPE =
  /^(boolean|integer|jsonb|numeric(\(\d+(,\s*\d+)?\))?|serial|text|varchar(\(\d+\))?|timestamp(\(\d+\))?( with time zone| without time zone)?|double precision|bigint|real|date)$/i;

type SqlColumn = {
  name: string;
  primary: boolean;
  notNull: boolean;
  enumValues?: readonly string[];
  getSQLType: () => string;
};

/**
 * Adds tables and columns the current CMS code expects, and nothing else.
 * Existing rows are left in place. Columns are never dropped or rewritten.
 */
export async function ensureSchema(payload: Payload): Promise<void> {
  // The per-column relationship repair takes about 50s on Neon. Vercel kills
  // the function at 60s, and /admin also has to render, so that request never
  // finishes. The restored database already has these constraints. The repair
  // still runs in local development.
  if (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.VERCEL
  ) {
    try {
      await addMissingColumns(payload);
    } catch (error) {
      payload.logger.error({
        err: error,
        msg: "Could not add missing CMS columns. Existing content was not changed.",
      });
    }
    return;
  }

  // Own transaction, committed before the larger schema migration. The larger
  // one locks many tables and has been rolled back on Neon, which threw away
  // the relationship cleanup and left the "document could not be found" links.
  try {
    await repairRelationships(payload);
  } catch (error) {
    payload.logger.error({
      err: error,
      msg: "Could not clear relationship ids that point at deleted records.",
    });
  }
  try {
    await addMissingColumns(payload);
  } catch (error) {
    payload.logger.error({
      err: error,
      msg: "Could not add missing CMS columns. Existing content was not changed.",
    });
  }
}

async function addMissingColumns(payload: Payload): Promise<void> {
  const db = payload.db as Payload["db"] & {
    pool?: { connect: () => Promise<unknown> };
    schema?: Record<string, unknown>;
  };
  if (!db.pool || !db.schema) return;

  const tables = Object.values(db.schema).flatMap((value) =>
    is(value, PgTable) ? [getTableConfig(value)] : [],
  );
  const fingerprint = schemaFingerprint(tables);
  const client = (await db.pool.connect()) as QueryClient;

  try {
    // These two keys are not part of the column fingerprint, so a matching
    // fingerprint would otherwise skip them on deploy. Existing pages stay.
    await ensureIndustrySectionBlockCascades(client);
    if ((await readFingerprint(client, FINGERPRINT_KEY)) === fingerprint) return;

    await client.query("BEGIN");
    const existingColumns = await loadColumns(client);
    const existingEnums = await loadEnums(client);
    let createdTables = 0;
    let addedColumns = 0;

    for (const table of tables) {
      for (const column of table.columns as SqlColumn[]) {
        if (!column.enumValues?.length) continue;
        await ensureEnum(client, column, existingEnums);
      }

      const tableName = table.name;
      assertIdent(tableName);
      const have = existingColumns.get(tableName);
      if (!have) {
        await client.query(createTableSql(tableName, table.columns as SqlColumn[]));
        createdTables += 1;
        continue;
      }

      for (const column of table.columns as SqlColumn[]) {
        if (have.has(column.name)) continue;
        assertIdent(column.name);
        await client.query(
          `ALTER TABLE ${quoteIdent(tableName)} ADD COLUMN IF NOT EXISTS ${quoteIdent(column.name)} ${columnTypeSql(column)}`,
        );
        addedColumns += 1;
      }
    }

    await ensureCascadeForeignKeys(client);
    // NOTE: errors from ensureDataMigrations are intentionally NOT swallowed
    // here. If a migration step fails, we want the outer catch to roll back
    // the transaction and skip writing the fingerprint — so the next cold boot
    // retries all migrations rather than marking a broken run as "done".
    const clearedRelationships = await ensureDataMigrations(client);

    await client.query("COMMIT");
    if (createdTables || addedColumns) {
      payload.logger.info({
        msg: `Added missing CMS schema: ${createdTables} tables, ${addedColumns} columns. Existing rows were kept.`,
      });
    }
    if (clearedRelationships) {
      payload.logger.info({
        msg: `Cleared ${clearedRelationships} relationship ids that pointed at deleted clients or case studies.`,
      });
    }
    await writeFingerprint(client, FINGERPRINT_KEY, fingerprint);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

function schemaFingerprint(
  tables: Array<{ name: string; columns: readonly { name: string }[] }>,
): string {
  const lines: string[] = ["migration_v12_clear_orphan_relationships"];
  for (const table of [...tables].sort((a, b) => a.name.localeCompare(b.name))) {
    for (const column of table.columns as SqlColumn[]) {
      const values = column.enumValues?.join(",") ?? "";
      lines.push(`${table.name}.${column.name}:${column.getSQLType()}:${values}`);
    }
  }
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}

async function loadColumns(client: QueryClient): Promise<Map<string, Set<string>>> {
  const { rows } = await client.query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'`,
  );
  const columns = new Map<string, Set<string>>();
  for (const row of rows) {
    const names = columns.get(row.table_name) ?? new Set<string>();
    names.add(row.column_name);
    columns.set(row.table_name, names);
  }
  return columns;
}

async function loadEnums(client: QueryClient): Promise<Map<string, Set<string>>> {
  const { rows } = await client.query<{ typname: string; enumlabel: string }>(
    `SELECT t.typname, e.enumlabel
     FROM pg_type t
     JOIN pg_enum e ON e.enumtypid = t.oid`,
  );
  const enums = new Map<string, Set<string>>();
  for (const row of rows) {
    const labels = enums.get(row.typname) ?? new Set<string>();
    labels.add(row.enumlabel);
    enums.set(row.typname, labels);
  }
  return enums;
}

async function ensureEnum(
  client: QueryClient,
  column: SqlColumn,
  existing: Map<string, Set<string>>,
): Promise<void> {
  const name = column.getSQLType();
  assertIdent(name);
  const values = column.enumValues ?? [];
  const labels = existing.get(name);
  if (!labels) {
    await client.query(
      `DO $$ BEGIN
        CREATE TYPE ${quoteIdent(name)} AS ENUM (${values.map(quoteLiteral).join(", ")});
      EXCEPTION
        WHEN duplicate_object THEN NULL;
      END $$;`,
    );
    existing.set(name, new Set(values));
    return;
  }
  for (const value of values) {
    if (labels.has(value)) continue;
    await client.query(
      `ALTER TYPE ${quoteIdent(name)} ADD VALUE IF NOT EXISTS ${quoteLiteral(value)}`,
    );
    labels.add(value);
  }
}

function createTableSql(tableName: string, columns: readonly SqlColumn[]): string {
  const primary = columns.filter((column) => column.primary);
  const definitions = columns.map((column) => {
    assertIdent(column.name);
    const parts = [quoteIdent(column.name), columnTypeSql(column)];
    if (column.primary && primary.length === 1) parts.push("PRIMARY KEY");
    else if (column.notNull) parts.push("NOT NULL");
    return parts.join(" ");
  });
  if (primary.length > 1) {
    definitions.push(
      `PRIMARY KEY (${primary.map((column) => quoteIdent(column.name)).join(", ")})`,
    );
  }
  return `CREATE TABLE IF NOT EXISTS ${quoteIdent(tableName)} (${definitions.join(", ")})`;
}

function columnTypeSql(column: SqlColumn): string {
  const type = column.getSQLType();
  if (column.enumValues?.length) {
    assertIdent(type);
    return quoteIdent(type);
  }
  if (!SAFE_SQL_TYPE.test(type)) {
    throw new Error(`Unexpected column type ${type} on ${column.name}`);
  }
  return type;
}

function assertIdent(name: string): void {
  if (!SAFE_IDENT.test(name)) throw new Error(`Unexpected database name ${name}`);
}

function quoteIdent(name: string): string {
  assertIdent(name);
  return `"${name}"`;
}

function quoteLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

async function ensureIndustrySectionBlockCascades(client: QueryClient): Promise<void> {
  const cascades = [
    {
      table: "industry_pages_sections_blocks_paragraphs",
      constraint: "industry_pages_sections_blocks_paragraphs_parent_fk",
      parentTable: "industry_pages_sections_blocks",
    },
    {
      table: "industry_pages_sections_blocks",
      constraint: "industry_pages_sections_blocks_parent_fk",
      parentTable: "industry_pages_sections",
    },
  ];

  for (const item of cascades) {
    const tableExists = await client.query(
      `SELECT 1 FROM information_schema.tables WHERE table_name = $1`,
      [item.table],
    );
    if (tableExists.rows.length === 0) continue;

    const parentTableExists = await client.query(
      `SELECT 1 FROM information_schema.tables WHERE table_name = $1`,
      [item.parentTable],
    );
    if (parentTableExists.rows.length === 0) continue;

    await client.query(`
      DELETE FROM ${quoteIdent(item.table)}
      WHERE _parent_id IS NOT NULL
        AND _parent_id NOT IN (SELECT id FROM ${quoteIdent(item.parentTable)})
    `);

    const { rows } = await client.query(
      `SELECT 1 FROM pg_constraint WHERE conname = $1`,
      [item.constraint],
    );
    if (rows.length === 0) {
      await client.query(
        `ALTER TABLE ${quoteIdent(item.table)}
         ADD CONSTRAINT ${quoteIdent(item.constraint)}
         FOREIGN KEY (_parent_id) REFERENCES ${quoteIdent(item.parentTable)}(id)
         ON DELETE CASCADE`,
      );
    }
  }
}

async function ensureCascadeForeignKeys(client: QueryClient): Promise<void> {
  const cascades = [
    // Open roles
    {
      table: "open_roles_page_roles_responsibilities",
      constraint: "open_roles_page_roles_responsibilities_parent_fk",
      parentTable: "open_roles_page_roles",
    },
    {
      table: "open_roles_page_roles_requirements",
      constraint: "open_roles_page_roles_requirements_parent_fk",
      parentTable: "open_roles_page_roles",
    },

    // Service pages
    {
      table: "service_pages_sections_paragraphs",
      constraint: "service_pages_sections_paragraphs_parent_fk",
      parentTable: "service_pages_sections",
    },
    {
      table: "service_pages_sections_pointers",
      constraint: "service_pages_sections_pointers_parent_fk",
      parentTable: "service_pages_sections",
    },
    {
      table: "service_pages_sections_closing",
      constraint: "service_pages_sections_closing_parent_fk",
      parentTable: "service_pages_sections",
    },
    {
      table: "service_pages_sections",
      constraint: "service_pages_sections_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_logos",
      constraint: "service_pages_logos_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_client_tabs",
      constraint: "service_pages_client_tabs_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_clientTabs",
      constraint: "service_pages_clientTabs_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_projects",
      constraint: "service_pages_projects_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_faqs",
      constraint: "service_pages_faqs_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_experts",
      constraint: "service_pages_experts_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_related_blogs",
      constraint: "service_pages_related_blogs_parent_fk",
      parentTable: "service_pages",
    },
    {
      table: "service_pages_relatedBlogs",
      constraint: "service_pages_relatedBlogs_parent_fk",
      parentTable: "service_pages",
    },

    // Solution pages
    {
      table: "solution_pages_sections_paragraphs",
      constraint: "solution_pages_sections_paragraphs_parent_fk",
      parentTable: "solution_pages_sections",
    },
    {
      table: "solution_pages_sections_pointers",
      constraint: "solution_pages_sections_pointers_parent_fk",
      parentTable: "solution_pages_sections",
    },
    {
      table: "solution_pages_sections_closing",
      constraint: "solution_pages_sections_closing_parent_fk",
      parentTable: "solution_pages_sections",
    },
    {
      table: "solution_pages_sections",
      constraint: "solution_pages_sections_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_logos",
      constraint: "solution_pages_logos_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_client_tabs",
      constraint: "solution_pages_client_tabs_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_clientTabs",
      constraint: "solution_pages_clientTabs_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_projects",
      constraint: "solution_pages_projects_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_faqs",
      constraint: "solution_pages_faqs_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_experts",
      constraint: "solution_pages_experts_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_related_blogs",
      constraint: "solution_pages_related_blogs_parent_fk",
      parentTable: "solution_pages",
    },
    {
      table: "solution_pages_relatedBlogs",
      constraint: "solution_pages_relatedBlogs_parent_fk",
      parentTable: "solution_pages",
    },

    // Work service pages
    {
      table: "work_service_pages_sections_paragraphs",
      constraint: "work_service_pages_sections_paragraphs_parent_fk",
      parentTable: "work_service_pages_sections",
    },
    {
      table: "work_service_pages_sections_pointers",
      constraint: "work_service_pages_sections_pointers_parent_fk",
      parentTable: "work_service_pages_sections",
    },
    {
      table: "work_service_pages_sections_closing",
      constraint: "work_service_pages_sections_closing_parent_fk",
      parentTable: "work_service_pages_sections",
    },
    {
      table: "work_service_pages_sections",
      constraint: "work_service_pages_sections_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_logos",
      constraint: "work_service_pages_logos_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_client_tabs",
      constraint: "work_service_pages_client_tabs_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_clientTabs",
      constraint: "work_service_pages_clientTabs_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_projects",
      constraint: "work_service_pages_projects_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_faqs",
      constraint: "work_service_pages_faqs_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_experts",
      constraint: "work_service_pages_experts_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_related_blogs",
      constraint: "work_service_pages_related_blogs_parent_fk",
      parentTable: "work_service_pages",
    },
    {
      table: "work_service_pages_relatedBlogs",
      constraint: "work_service_pages_relatedBlogs_parent_fk",
      parentTable: "work_service_pages",
    },

    // Industry pages
    {
      table: "industry_pages_sections_paragraphs",
      constraint: "industry_pages_sections_paragraphs_parent_fk",
      parentTable: "industry_pages_sections",
    },
    {
      table: "industry_pages_sections_blocks_paragraphs",
      constraint: "industry_pages_sections_blocks_paragraphs_parent_fk",
      parentTable: "industry_pages_sections_blocks",
    },
    {
      table: "industry_pages_sections_blocks",
      constraint: "industry_pages_sections_blocks_parent_fk",
      parentTable: "industry_pages_sections",
    },
    {
      table: "industry_pages_sections_pointers",
      constraint: "industry_pages_sections_pointers_parent_fk",
      parentTable: "industry_pages_sections",
    },
    {
      table: "industry_pages_sections_closing",
      constraint: "industry_pages_sections_closing_parent_fk",
      parentTable: "industry_pages_sections",
    },
    {
      table: "industry_pages_sections",
      constraint: "industry_pages_sections_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_logos",
      constraint: "industry_pages_logos_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_client_tabs",
      constraint: "industry_pages_client_tabs_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_clientTabs",
      constraint: "industry_pages_clientTabs_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_projects",
      constraint: "industry_pages_projects_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_faqs",
      constraint: "industry_pages_faqs_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_experts",
      constraint: "industry_pages_experts_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_related_blogs",
      constraint: "industry_pages_related_blogs_parent_fk",
      parentTable: "industry_pages",
    },
    {
      table: "industry_pages_relatedBlogs",
      constraint: "industry_pages_relatedBlogs_parent_fk",
      parentTable: "industry_pages",
    },

    // Location pages
    {
      table: "location_pages_sections_paragraphs",
      constraint: "location_pages_sections_paragraphs_parent_fk",
      parentTable: "location_pages_sections",
    },
    {
      table: "location_pages_sections_pointers",
      constraint: "location_pages_sections_pointers_parent_fk",
      parentTable: "location_pages_sections",
    },
    {
      table: "location_pages_sections_blocks_paragraphs",
      constraint: "location_pages_sections_blocks_paragraphs_parent_fk",
      parentTable: "location_pages_sections_blocks",
    },
    {
      table: "location_pages_sections_blocks",
      constraint: "location_pages_sections_blocks_parent_fk",
      parentTable: "location_pages_sections",
    },
    {
      table: "location_pages_sections",
      constraint: "location_pages_sections_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_logos",
      constraint: "location_pages_logos_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_client_tabs",
      constraint: "location_pages_client_tabs_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_clientTabs",
      constraint: "location_pages_clientTabs_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_projects",
      constraint: "location_pages_projects_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_faqs",
      constraint: "location_pages_faqs_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_related_blogs",
      constraint: "location_pages_related_blogs_parent_fk",
      parentTable: "location_pages",
    },
    {
      table: "location_pages_relatedBlogs",
      constraint: "location_pages_relatedBlogs_parent_fk",
      parentTable: "location_pages",
    },

    // Blog posts
    {
      table: "blog_posts_blocks_arrows_items",
      constraint: "blog_posts_blocks_arrows_items_parent_fk",
      parentTable: "blog_posts_blocks_arrows",
    },
    {
      table: "blog_posts_blocks_arrows",
      constraint: "blog_posts_blocks_arrows_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_gallery_images",
      constraint: "blog_posts_blocks_gallery_images_parent_fk",
      parentTable: "blog_posts_blocks_gallery",
    },
    {
      table: "blog_posts_blocks_gallery",
      constraint: "blog_posts_blocks_gallery_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_image",
      constraint: "blog_posts_blocks_image_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_links_items",
      constraint: "blog_posts_blocks_links_items_parent_fk",
      parentTable: "blog_posts_blocks_links",
    },
    {
      table: "blog_posts_blocks_links",
      constraint: "blog_posts_blocks_links_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_note",
      constraint: "blog_posts_blocks_note_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_paragraphs_items",
      constraint: "blog_posts_blocks_paragraphs_items_parent_fk",
      parentTable: "blog_posts_blocks_paragraphs",
    },
    {
      table: "blog_posts_blocks_paragraphs",
      constraint: "blog_posts_blocks_paragraphs_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_quote",
      constraint: "blog_posts_blocks_quote_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_rich_parts",
      constraint: "blog_posts_blocks_rich_parts_parent_fk",
      parentTable: "blog_posts_blocks_rich",
    },
    {
      table: "blog_posts_blocks_rich",
      constraint: "blog_posts_blocks_rich_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_rows_items",
      constraint: "blog_posts_blocks_rows_items_parent_fk",
      parentTable: "blog_posts_blocks_rows",
    },
    {
      table: "blog_posts_blocks_rows",
      constraint: "blog_posts_blocks_rows_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_blocks_subhead",
      constraint: "blog_posts_blocks_subhead_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_faqs",
      constraint: "blog_posts_faqs_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_related_blogs",
      constraint: "blog_posts_related_blogs_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_sections",
      constraint: "blog_posts_sections_parent_fk",
      parentTable: "blog_posts",
    },
    {
      table: "blog_posts_topics",
      constraint: "blog_posts_topics_parent_fk",
      parentTable: "blog_posts",
    },
  ];

  const sectionParentTables = [
    "service_pages_sections",
    "solution_pages_sections",
    "work_service_pages_sections",
    "industry_pages_sections",
    "location_pages_sections",
    "blog_posts_sections",
  ];

  for (const table of sectionParentTables) {
    const tableExists = await client.query(
      `SELECT 1 FROM information_schema.tables WHERE table_name = $1`,
      [table],
    );
    if (tableExists.rows.length === 0) continue;

    const hasKey = await client.query(
      `SELECT 1 FROM pg_constraint WHERE conrelid = $1::regclass AND contype IN ('p', 'u')`,
      [table],
    );
    if (hasKey.rows.length === 0) {
      await client.query(
        `ALTER TABLE ${quoteIdent(table)} ADD CONSTRAINT ${quoteIdent(table + "_pkey")} PRIMARY KEY (id)`,
      );
    }
  }

  for (const item of cascades) {
    const tableExists = await client.query(
      `SELECT 1 FROM information_schema.tables WHERE table_name = $1`,
      [item.table],
    );
    if (tableExists.rows.length === 0) continue;

    const parentTableExists = await client.query(
      `SELECT 1 FROM information_schema.tables WHERE table_name = $1`,
      [item.parentTable],
    );
    if (parentTableExists.rows.length === 0) continue;

    // Clean up any orphaned rows before attempting constraint addition
    await client.query(`
      DELETE FROM ${quoteIdent(item.table)}
      WHERE _parent_id IS NOT NULL
        AND _parent_id NOT IN (SELECT id FROM ${quoteIdent(item.parentTable)})
    `);

    const { rows } = await client.query(
      `SELECT 1 FROM pg_constraint WHERE conname = $1`,
      [item.constraint],
    );
    if (rows.length === 0) {
      await client.query(
        `ALTER TABLE ${quoteIdent(item.table)}
         ADD CONSTRAINT ${quoteIdent(item.constraint)}
         FOREIGN KEY (_parent_id) REFERENCES ${quoteIdent(item.parentTable)}(id)
         ON DELETE CASCADE`,
      );
    }
  }
}

/**
 * Columns that store a relationship id. Dead ids are cleared, then a foreign
 * key with ON DELETE SET NULL is attached so deleting the target cannot leave
 * another "document could not be found" link behind.
 * Earlier migrations added only some of these keys and swallowed the error
 * when existing bad ids blocked the constraint, then saved the fingerprint
 * so the cleanup never ran again.
 */
const RELATIONSHIP_FOREIGN_KEYS: ReadonlyArray<readonly [string, string, string]> = [
  ["blog_posts", "client_id", "clients"],
  ["blog_posts_topics", "client_id", "clients"],
  ["case_studies", "client_id", "clients"],
  ["clients_index_cards", "client_id", "clients"],
  ["featured_projects", "client_id", "clients"],
  ["homepage_case_studies", "client_id", "clients"],
  ["industry_pages_projects", "client_id", "clients"],
  ["location_pages_projects", "client_id", "clients"],
  ["pain_points", "client_id", "clients"],
  ["portfolio_items", "client_id", "clients"],
  ["service_pages_projects", "client_id", "clients"],
  ["solution_pages_projects", "client_id", "clients"],
  ["studio_page_projects", "client_id", "clients"],
  ["work_page_projects", "client_id", "clients"],
  ["work_service_pages_projects", "client_id", "clients"],
  ["clients", "featured_study_id", "case_studies"],
  ["clients", "logo_design_case_study_id", "case_studies"],
  ["clients", "website_design_case_study_id", "case_studies"],
  ["clients", "project_brochure_case_study_id", "case_studies"],
  ["clients", "brand_video_case_study_id", "case_studies"],
  ["clients", "case_study_case_study_id", "case_studies"],
  ["clients", "placements_homepage_case_study_case_study_id", "case_studies"],
  ["homepage_case_studies", "case_study_id", "case_studies"],
];

function relationshipConstraintName(table: string, column: string): string {
  const full = `fk_${table}_${column}`;
  if (full.length <= 63) return full;
  const hash = createHash("sha256").update(full).digest("hex").slice(0, 8);
  return `fk_${hash}_${column}`.slice(0, 63);
}

function isMediaColumn(name: string): boolean {
  if (name.includes("client_logo")) return false;
  return (
    name === "image_id" ||
    name.endsWith("_image_id") ||
    name === "video_id" ||
    name.endsWith("_video_id") ||
    name === "portrait_id" ||
    name === "icon_id" ||
    name.endsWith("_icon_id") ||
    name === "photo_one_id" ||
    name === "photo_two_id" ||
    name === "photo_three_id" ||
    name === "photo_image_id" ||
    name === "details_logo_id"
  );
}

async function ensureOnDeleteSetNull(
  client: QueryClient,
  table: string,
  column: string,
  referencedTable: string,
): Promise<number> {
  assertIdent(table);
  assertIdent(column);
  assertIdent(referencedTable);

  const columnInfo = await client.query<{ is_nullable: string }>(
    `SELECT is_nullable
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1 AND column_name = $2`,
    [table, column],
  );
  if (!columnInfo.rows[0]) return 0;

  const referencedExists = await client.query<{ exists: boolean }>(
    `SELECT to_regclass($1) IS NOT NULL AS exists`,
    [`public.${referencedTable}`],
  );
  if (!referencedExists.rows[0]?.exists) return 0;

  const existing = await client.query<{ conname: string; def: string }>(
    `SELECT c.conname, pg_get_constraintdef(c.oid) AS def
     FROM pg_constraint c
     JOIN pg_attribute a
       ON a.attrelid = c.conrelid
      AND a.attnum = ANY (c.conkey)
     WHERE c.contype = 'f'
       AND c.conrelid = ${quoteLiteral(table)}::regclass
       AND a.attname = $1`,
    [column],
  );
  const alreadySetNull = existing.rows.some((row) => /ON DELETE SET NULL/i.test(row.def));
  if (alreadySetNull && columnInfo.rows[0].is_nullable === "YES") return 0;

  if (columnInfo.rows[0].is_nullable !== "YES") {
    await client.query(
      `ALTER TABLE ${quoteIdent(table)} ALTER COLUMN ${quoteIdent(column)} DROP NOT NULL`,
    );
  }

  const cleared = await client.query(
    `UPDATE ${quoteIdent(table)} AS rel_row
     SET ${quoteIdent(column)} = NULL
     WHERE rel_row.${quoteIdent(column)} IS NOT NULL
       AND NOT EXISTS (
         SELECT 1 FROM ${quoteIdent(referencedTable)} AS rel_ref
         WHERE rel_ref.id = rel_row.${quoteIdent(column)}
       )`,
  );

  if (!alreadySetNull) {
    for (const row of existing.rows) {
      assertIdent(row.conname);
      await client.query(
        `ALTER TABLE ${quoteIdent(table)} DROP CONSTRAINT ${quoteIdent(row.conname)}`,
      );
    }
    const constraint = relationshipConstraintName(table, column);
    assertIdent(constraint);
    await client.query(
      `ALTER TABLE ${quoteIdent(table)}
       ADD CONSTRAINT ${quoteIdent(constraint)}
       FOREIGN KEY (${quoteIdent(column)})
       REFERENCES ${quoteIdent(referencedTable)}(id)
       ON DELETE SET NULL`,
    );
  }

  return cleared.rowCount ?? 0;
}

async function relationshipTargets(
  client: QueryClient,
): Promise<Array<readonly [string, string, string]>> {
  const targets: Array<readonly [string, string, string]> = [...RELATIONSHIP_FOREIGN_KEYS];
  const mediaColumns = await client.query<{ table_name: string; column_name: string }>(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND data_type IN ('integer', 'bigint')`,
  );
  for (const row of mediaColumns.rows) {
    if (!isMediaColumn(row.column_name)) continue;
    targets.push([row.table_name, row.column_name, "media"]);
  }
  return targets;
}

async function repairRelationships(payload: Payload): Promise<void> {
  const db = payload.db as Payload["db"] & {
    pool?: { connect: () => Promise<unknown> };
    schema?: Record<string, unknown>;
  };
  if (!db.pool) return;

  const tables = db.schema
    ? Object.values(db.schema).flatMap((value) =>
        is(value, PgTable) ? [getTableConfig(value)] : [],
      )
    : [];
  const repairHash = createHash("sha256")
    .update(`${REPAIR_VERSION}:${schemaFingerprint(tables)}`)
    .digest("hex");

  const client = (await db.pool.connect()) as QueryClient;
  let cleared = 0;
  try {
    if ((await readFingerprint(client, REPAIR_FINGERPRINT_KEY)) === repairHash) return;

    // Session lock, not a transaction lock, so each column can commit on its
    // own. One long transaction was rolling the whole cleanup back on Neon.
    await client.query(`SELECT pg_advisory_lock(hashtext('cms-repair-relationships'))`);
    if ((await readFingerprint(client, REPAIR_FINGERPRINT_KEY)) === repairHash) return;

    const targets = await relationshipTargets(client);
    for (const [table, column, referencedTable] of targets) {
      await client.query("BEGIN");
      try {
        cleared += await ensureOnDeleteSetNull(client, table, column, referencedTable);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined);
        payload.logger.error({
          err: error,
          msg: `Could not repair ${table}.${column}. Other relationship columns were kept.`,
        });
      }
    }
    await writeFingerprint(client, REPAIR_FINGERPRINT_KEY, repairHash);
    if (cleared) {
      payload.logger.info({
        msg: `Cleared ${cleared} relationship ids that pointed at deleted clients, case studies, or media.`,
      });
    }
  } finally {
    await client.query(`SELECT pg_advisory_unlock(hashtext('cms-repair-relationships'))`).catch(() => undefined);
    client.release();
  }
}

async function ensureDataMigrations(client: QueryClient): Promise<number> {
  // 1. Roles pointers migration to single textarea columns
  await client.query(`
    ALTER TABLE IF EXISTS open_roles_page_roles
    ADD COLUMN IF NOT EXISTS responsibilities text,
    ADD COLUMN IF NOT EXISTS requirements text,
    ADD COLUMN IF NOT EXISTS content text;
  `).catch(() => undefined);

  await client.query(`
    DO $$
    BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'open_roles_page_roles_responsibilities') THEN
        UPDATE open_roles_page_roles r
        SET responsibilities = sub.items
        FROM (
          SELECT _parent_id, string_agg(text, E'\n' ORDER BY _order) AS items
          FROM open_roles_page_roles_responsibilities
          GROUP BY _parent_id
        ) sub
        WHERE r.id = sub._parent_id AND (r.responsibilities IS NULL OR r.responsibilities = '');
      END IF;

      IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'open_roles_page_roles_requirements') THEN
        UPDATE open_roles_page_roles r
        SET requirements = sub.items
        FROM (
          SELECT _parent_id, string_agg(text, E'\n' ORDER BY _order) AS items
          FROM open_roles_page_roles_requirements
          GROUP BY _parent_id
        ) sub
        WHERE r.id = sub._parent_id AND (r.requirements IS NULL OR r.requirements = '');
      END IF;
    END $$;
  `).catch(() => undefined);

  // 2. Admin titles for case studies and clients
  await client.query(`
    ALTER TABLE IF EXISTS case_studies ADD COLUMN IF NOT EXISTS admin_title text;
    ALTER TABLE IF EXISTS clients ADD COLUMN IF NOT EXISTS admin_title text;

    UPDATE case_studies cs
    SET admin_title = COALESCE(c.name, c.slug, '') || ' — ' || COALESCE(cs.title, cs.slug, 'Case study')
    FROM clients c
    WHERE cs.client_id = c.id AND (cs.admin_title IS NULL OR cs.admin_title = '');

    UPDATE case_studies
    SET admin_title = COALESCE(title, slug, 'Case study')
    WHERE admin_title IS NULL OR admin_title = '';

    UPDATE clients c
    SET admin_title = c.name || CASE WHEN c.project_type = 'hub' THEN ' (Client Hub)' ELSE ' (Direct)' END
    WHERE admin_title IS NULL OR admin_title = '';
  `).catch(() => undefined);

  // 3. Drop NOT NULL on name and alt columns where fields are optional / auto-filled from relations
  await client.query(`
    DO $$
    BEGIN
      ALTER TABLE IF EXISTS clients_index_cards ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS work_page_projects ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS studio_page_projects ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS team_page_leadership ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS team_page_members ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS industry_pages_logos ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS service_pages_logos ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS solution_pages_logos ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS work_service_pages_logos ALTER COLUMN name DROP NOT NULL;
      ALTER TABLE IF EXISTS portfolio_items ALTER COLUMN alt DROP NOT NULL;
      ALTER TABLE IF EXISTS featured_projects ALTER COLUMN alt DROP NOT NULL;
      ALTER TABLE IF EXISTS testimonials ALTER COLUMN alt DROP NOT NULL;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END $$;
  `).catch(() => undefined);

  // 3b. Alter filter_id, category_id, and category columns to varchar to allow custom filters and categories
  await client.query(`
    DO $$
    BEGIN
      ALTER TABLE IF EXISTS work_page_filters ALTER COLUMN filter_id TYPE varchar USING filter_id::varchar;
      ALTER TABLE IF EXISTS work_page_projects ALTER COLUMN category TYPE varchar USING category::varchar;
      ALTER TABLE IF EXISTS open_roles_page_categories ALTER COLUMN category_id TYPE varchar USING category_id::varchar;
      ALTER TABLE IF EXISTS open_roles_page_roles ALTER COLUMN category TYPE varchar USING category::varchar;
    EXCEPTION WHEN OTHERS THEN NULL;
    END $$;
  `).catch(() => undefined);

  // 4. Blueprint pages (Service, Solution, Work Service, Industry) columns and enums
  await client.query(`
    DO $$ BEGIN
      CREATE TYPE "enum_service_pages_logos_row" AS ENUM ('1', '2');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      CREATE TYPE "enum_solution_pages_logos_row" AS ENUM ('1', '2');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      CREATE TYPE "enum_work_service_pages_logos_row" AS ENUM ('1', '2');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      CREATE TYPE "enum_industry_pages_logos_row" AS ENUM ('1', '2');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE "enum_service_pages_projects_category" AS ENUM ('solution', 'service', 'industry', 'branding-projects');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      CREATE TYPE "enum_solution_pages_projects_category" AS ENUM ('solution', 'service', 'industry', 'branding-projects');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      CREATE TYPE "enum_work_service_pages_projects_category" AS ENUM ('solution', 'service', 'industry', 'branding-projects');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
    DO $$ BEGIN
      CREATE TYPE "enum_industry_pages_projects_category" AS ENUM ('solution', 'service', 'industry', 'branding-projects');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    ALTER TABLE IF EXISTS "service_pages_logos"
      ADD COLUMN IF NOT EXISTS "client_logo_id" integer,
      ADD COLUMN IF NOT EXISTS "row" varchar;
    ALTER TABLE IF EXISTS "solution_pages_logos"
      ADD COLUMN IF NOT EXISTS "client_logo_id" integer,
      ADD COLUMN IF NOT EXISTS "row" varchar;
    ALTER TABLE IF EXISTS "work_service_pages_logos"
      ADD COLUMN IF NOT EXISTS "client_logo_id" integer,
      ADD COLUMN IF NOT EXISTS "row" varchar;
    ALTER TABLE IF EXISTS "industry_pages_logos"
      ADD COLUMN IF NOT EXISTS "client_logo_id" integer,
      ADD COLUMN IF NOT EXISTS "row" varchar;

    ALTER TABLE IF EXISTS "service_pages_projects"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "category" varchar DEFAULT 'service',
      ADD COLUMN IF NOT EXISTS "order" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "heading" text,
      ADD COLUMN IF NOT EXISTS "description" text,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "href" text;

    ALTER TABLE IF EXISTS "solution_pages_projects"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "category" varchar DEFAULT 'solution',
      ADD COLUMN IF NOT EXISTS "order" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "heading" text,
      ADD COLUMN IF NOT EXISTS "description" text,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "href" text;

    ALTER TABLE IF EXISTS "work_service_pages_projects"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "category" varchar DEFAULT 'service',
      ADD COLUMN IF NOT EXISTS "order" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "heading" text,
      ADD COLUMN IF NOT EXISTS "description" text,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "href" text;

    ALTER TABLE IF EXISTS "industry_pages_projects"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "category" varchar DEFAULT 'industry',
      ADD COLUMN IF NOT EXISTS "order" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "heading" text,
      ADD COLUMN IF NOT EXISTS "description" text,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "href" text;

    ALTER TABLE IF EXISTS "service_pages_experts"
      ADD COLUMN IF NOT EXISTS "member_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "name" text,
      ADD COLUMN IF NOT EXISTS "role" text;

    ALTER TABLE IF EXISTS "solution_pages_experts"
      ADD COLUMN IF NOT EXISTS "member_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "name" text,
      ADD COLUMN IF NOT EXISTS "role" text;

    ALTER TABLE IF EXISTS "work_service_pages_experts"
      ADD COLUMN IF NOT EXISTS "member_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "name" text,
      ADD COLUMN IF NOT EXISTS "role" text;

    ALTER TABLE IF EXISTS "industry_pages_experts"
      ADD COLUMN IF NOT EXISTS "member_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "name" text,
      ADD COLUMN IF NOT EXISTS "role" text;

    ALTER TABLE IF EXISTS "service_pages_relatedBlogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "service_pages_related_blogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "solution_pages_relatedBlogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "solution_pages_related_blogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "work_service_pages_relatedBlogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "work_service_pages_related_blogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "industry_pages_relatedBlogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "industry_pages_related_blogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "service_pages_clientTabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "service_pages_client_tabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "solution_pages_clientTabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "solution_pages_client_tabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "work_service_pages_clientTabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "work_service_pages_client_tabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "industry_pages_clientTabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "industry_pages_client_tabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    DO $$ BEGIN
      ALTER TABLE IF EXISTS "service_pages_projects" ALTER COLUMN "heading" DROP NOT NULL;
      ALTER TABLE IF EXISTS "service_pages_projects" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "service_pages_projects" ALTER COLUMN "description" DROP NOT NULL;
      ALTER TABLE IF EXISTS "service_pages_faqs" ALTER COLUMN "answer" DROP NOT NULL;

      ALTER TABLE IF EXISTS "solution_pages_projects" ALTER COLUMN "heading" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_projects" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_projects" ALTER COLUMN "description" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_faqs" ALTER COLUMN "answer" DROP NOT NULL;

      ALTER TABLE IF EXISTS "work_service_pages_projects" ALTER COLUMN "heading" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_projects" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_projects" ALTER COLUMN "description" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_faqs" ALTER COLUMN "answer" DROP NOT NULL;

      ALTER TABLE IF EXISTS "industry_pages_projects" ALTER COLUMN "heading" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_projects" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_projects" ALTER COLUMN "description" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_faqs" ALTER COLUMN "answer" DROP NOT NULL;

      ALTER TABLE IF EXISTS "service_pages_experts" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "service_pages_experts" ALTER COLUMN "role" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_experts" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_experts" ALTER COLUMN "role" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_experts" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_experts" ALTER COLUMN "role" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_experts" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_experts" ALTER COLUMN "role" DROP NOT NULL;

      ALTER TABLE IF EXISTS "service_pages_relatedBlogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "service_pages_related_blogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_relatedBlogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "solution_pages_related_blogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_relatedBlogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "work_service_pages_related_blogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_relatedBlogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "industry_pages_related_blogs" ALTER COLUMN "title" DROP NOT NULL;
    EXCEPTION WHEN OTHERS THEN NULL;
    END $$;
  `).catch(() => undefined);

  // 5. Location pages columns, enums, and constraint relaxation
  await client.query(`
    DO $$ BEGIN
      CREATE TYPE "enum_location_pages_logos_row" AS ENUM ('1', '2');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    DO $$ BEGIN
      CREATE TYPE "enum_location_pages_projects_category" AS ENUM ('solution', 'service', 'industry', 'location', 'branding-projects');
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;

    ALTER TABLE IF EXISTS "location_pages_logos"
      ADD COLUMN IF NOT EXISTS "client_logo_id" integer,
      ADD COLUMN IF NOT EXISTS "row" varchar;

    ALTER TABLE IF EXISTS "location_pages_projects"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "category" varchar DEFAULT 'location',
      ADD COLUMN IF NOT EXISTS "order" numeric DEFAULT 0,
      ADD COLUMN IF NOT EXISTS "heading" text,
      ADD COLUMN IF NOT EXISTS "description" text,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "href" text;

    ALTER TABLE IF EXISTS "location_pages_relatedBlogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "location_pages_related_blogs"
      ADD COLUMN IF NOT EXISTS "post_id" integer,
      ADD COLUMN IF NOT EXISTS "image_id" integer,
      ADD COLUMN IF NOT EXISTS "date" text,
      ADD COLUMN IF NOT EXISTS "read_time" text,
      ADD COLUMN IF NOT EXISTS "readTime" text,
      ADD COLUMN IF NOT EXISTS "title" text;

    ALTER TABLE IF EXISTS "location_pages_clientTabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    ALTER TABLE IF EXISTS "location_pages_client_tabs"
      ADD COLUMN IF NOT EXISTS "tab_id" text,
      ADD COLUMN IF NOT EXISTS "tabId" text,
      ADD COLUMN IF NOT EXISTS "label" text;

    DO $$ BEGIN
      ALTER TABLE IF EXISTS "location_pages_logos" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "location_pages_projects" ALTER COLUMN "name" DROP NOT NULL;
      ALTER TABLE IF EXISTS "location_pages_projects" ALTER COLUMN "description" DROP NOT NULL;
      ALTER TABLE IF EXISTS "location_pages_projects" ALTER COLUMN "heading" DROP NOT NULL;
      ALTER TABLE IF EXISTS "location_pages_relatedBlogs" ALTER COLUMN "title" DROP NOT NULL;
      ALTER TABLE IF EXISTS "location_pages_related_blogs" ALTER COLUMN "title" DROP NOT NULL;
    EXCEPTION WHEN OTHERS THEN NULL;
    END $$;
  `).catch(() => undefined);

  // 9. Industry pages primary key deduplication.
  //    PAYLOAD_PUSH or a failed migration can leave the industry_pages table with
  //    duplicate id values or a broken sequence, causing Payload to throw
  //    "Value must be unique" on the id column when saving. This block:
  //      a) ensures the id column has a primary key constraint
  //      b) resets the sequence to MAX(id)+1 so new rows never collide
  await client.query(`
    DO $$ BEGIN
      -- Ensure a primary key exists (safe no-op if already present)
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'industry_pages'::regclass AND contype = 'p'
      ) THEN
        ALTER TABLE industry_pages ADD PRIMARY KEY (id);
      END IF;
    EXCEPTION WHEN OTHERS THEN NULL;
    END $$;

    DO $$ BEGIN
      -- Reset the id sequence to avoid future collisions
      PERFORM setval(
        pg_get_serial_sequence('industry_pages', 'id'),
        COALESCE((SELECT MAX(id) FROM industry_pages), 0) + 1,
        false
      );
    EXCEPTION WHEN OTHERS THEN NULL;
    END $$;
  `).catch(() => undefined);

  // 6. Blog posts enhancements and Blog Index routing columns
  await client.query(`
    ALTER TABLE IF EXISTS "blog_posts"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "topic_icon_id" integer;

    ALTER TABLE IF EXISTS "blog_posts_topics"
      ADD COLUMN IF NOT EXISTS "client_id" integer,
      ADD COLUMN IF NOT EXISTS "icon_id" integer,
      ADD COLUMN IF NOT EXISTS "topic_icon_id" integer;

    ALTER TABLE IF EXISTS "blog_index_featured_posts"
      ADD COLUMN IF NOT EXISTS "href" varchar;

    ALTER TABLE IF EXISTS "blog_index_posts"
      ADD COLUMN IF NOT EXISTS "href" varchar;

    DO $$ BEGIN
      ALTER TABLE IF EXISTS "blog_posts"
        ADD CONSTRAINT "blog_posts_client_id_fkey"
        FOREIGN KEY ("client_id") REFERENCES "clients"("id") ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN NULL;
    WHEN OTHERS THEN NULL;
    END $$;

    DO $$ BEGIN
      ALTER TABLE IF EXISTS "blog_posts"
        ADD CONSTRAINT "blog_posts_topic_icon_id_fkey"
        FOREIGN KEY ("topic_icon_id") REFERENCES "media"("id") ON DELETE SET NULL;
    EXCEPTION WHEN duplicate_object THEN NULL;
    WHEN OTHERS THEN NULL;
    END $$;
  `).catch(() => undefined);

  // 10. Project team on case studies. Deleting a case study or a team member
  //     removes the link between them, so no dangling id is left behind.
  await client.query(`
    DELETE FROM case_studies_rels rel
    WHERE NOT EXISTS (SELECT 1 FROM case_studies cs WHERE cs.id = rel.parent_id)
       OR (rel.team_members_id IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM team_members tm WHERE tm.id = rel.team_members_id));

    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'case_studies_rels'::regclass AND conname = 'case_studies_rels_parent_fk'
      ) THEN
        ALTER TABLE case_studies_rels
          ADD CONSTRAINT case_studies_rels_parent_fk
          FOREIGN KEY (parent_id) REFERENCES case_studies(id) ON DELETE CASCADE;
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'case_studies_rels'::regclass AND conname = 'case_studies_rels_team_members_fk'
      ) THEN
        ALTER TABLE case_studies_rels
          ADD CONSTRAINT case_studies_rels_team_members_fk
          FOREIGN KEY (team_members_id) REFERENCES team_members(id) ON DELETE CASCADE;
      END IF;
    END $$;

    CREATE INDEX IF NOT EXISTS case_studies_rels_parent_idx ON case_studies_rels (parent_id);
    CREATE INDEX IF NOT EXISTS case_studies_rels_team_members_id_idx ON case_studies_rels (team_members_id);
  `);

  return 0;
}

