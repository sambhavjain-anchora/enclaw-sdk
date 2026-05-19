/**
 * @enclaw/sdk — TypeScript helpers + payload schemas for authoring
 * Enclaw marketplace assets.
 *
 * Quick start:
 *
 *   import type { ListingDraft, SkillPayload } from "@enclaw/sdk/types";
 *   import { publish } from "@enclaw/sdk";
 *
 *   const draft: ListingDraft<"skill"> = {
 *     kind: "skill",
 *     slug: "csv-to-markdown",
 *     title: "CSV → Markdown",
 *     summary: "Convert CSV to a markdown table",
 *     version: "1.0.0",
 *     payload: {
 *       toolSchema: { name: "csv_to_markdown", description: "...", input_schema: { ... } },
 *     },
 *   };
 *
 *   await publish(draft, {
 *     marketplaceUrl: "https://anchora-api.enclaw.com",
 *     token: process.env.MARKETPLACE_TOKEN!,
 *   });
 */

export * from "./types/index.js";
export * from "./publish.js";
