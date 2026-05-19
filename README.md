# @enclaw/sdk

TypeScript SDK + payload schemas for authoring [Enclaw](https://github.com/sambhavjain-anchora/enclaw) marketplace assets.

The schemas are the source of truth for what every marketplace asset's `payload` field must look like. Authoring against them in TS means your editor enforces the shape — and what you publish is exactly what Enclaw's install pipeline expects, no manual reshaping.

## Install

```sh
pnpm add @enclaw/sdk
# or
npm install @enclaw/sdk
```

## Authentication

The marketplace authenticates publishers with GitHub OAuth. To get a token:

1. Open https://anchora.enclaw.com (or your central marketplace URL).
2. Click **Sign in with GitHub** in the top-right.
3. After consent, your token is stored in localStorage as `enclaw-marketplace-token`. Open DevTools → Application → Local Storage and copy it.
4. Set it as `MARKETPLACE_TOKEN` in your environment.

The token's good for 7 days; re-sign-in to refresh.

## Quick start — publish a skill

```ts
import type { ListingDraft } from "@enclaw/sdk/types";
import { publish } from "@enclaw/sdk";

const draft: ListingDraft<"skill"> = {
  kind: "skill",
  slug: "csv-to-markdown",
  title: "CSV → Markdown",
  summary: "Convert CSV text into a GitHub-flavoured markdown table.",
  tags: ["formatting", "productivity"],
  version: "1.0.0",
  changelogMd: "Initial release",
  payload: {
    toolSchema: {
      name: "csv_to_markdown",
      description: "Convert CSV text into a GitHub-flavoured markdown table.",
      input_schema: {
        type: "object",
        properties: {
          csv: { type: "string", description: "Raw CSV text." },
          hasHeader: { type: "boolean", description: "Treat the first row as headers.", default: true },
        },
        required: ["csv"],
      },
    },
    requiredScopes: [],
  },
};

const { listingId } = await publish(draft, {
  marketplaceUrl: "https://anchora-api.enclaw.com",
  token: process.env.MARKETPLACE_TOKEN!,
});

console.log(`Submitted. Track at https://anchora.enclaw.com/listings/${listingId}`);
```

`publish()` runs the marketplace's three-call sequence (create listing → upload version → submit for review) and returns once the listing is in `pending_review`. A marketplace admin reviews and approves/rejects via the marketplace `/admin` UI.

## Supported kinds

| Kind                | What it is                                                  | Schema                |
|---------------------|-------------------------------------------------------------|-----------------------|
| `skill`             | Callable tool (API wrapper, transformer, search, …)         | `SkillPayload`        |
| `integration`       | Connector placeholder — credentials set per-tenant on install | `IntegrationPayload`  |
| `agent_template`    | Pre-built agent — identity, model, default skills           | `AgentTemplatePayload` |
| `workflow_template` | Reusable multi-step workflow                                | `WorkflowTemplatePayload` |
| `squad_template`    | Multi-agent collaboration recipe                            | `SquadTemplatePayload` |

See `src/types/index.ts` for the full type definitions, including JSDoc on every field.

## Constraints (v1)

- **2 pending submissions per publisher.** Once one of your submitted listings is approved or rejected, you can submit another. Admins bypass this cap.
- **Slug uniqueness per kind.** `skill/csv-to-markdown` and `integration/csv-to-markdown` can co-exist; two `skill/csv-to-markdown` cannot.
- **Versions are append-only.** You can't edit a published version's payload — bump the semver and submit a new one.

## Why a separate repo

Source code for Enclaw itself lives in a private repo. The SDK is public so any developer can author marketplace assets without needing access to Enclaw internals — same pattern as a wp-cli or `@aws-sdk` for AWS services.

## License

MIT
