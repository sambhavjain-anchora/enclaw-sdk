/**
 * Public payload schemas for Enclaw marketplace assets.
 *
 * Each marketplace listing has a `kind` and a `payload`. The payload's
 * shape depends on the kind — these are the source-of-truth types
 * Enclaw expects on the receiving end. Authoring against them means
 * the install pipeline on a customer's Enclaw instance can clone or
 * bind your asset without manual reshaping.
 *
 * Add `import type { SkillPayload, ... } from "@enclaw/sdk/types"` in
 * your authoring code, then export a typed const — that gets you both
 * editor autocomplete + a runtime guarantee that what you publish
 * matches what Enclaw will install.
 */

export type MarketplaceKind =
  | "skill"
  | "integration"
  | "agent_template"
  | "workflow_template"
  | "squad_template";

// ── Skill ──────────────────────────────────────────────────────

/**
 * A skill is a callable tool an agent can invoke. The toolSchema mirrors
 * Anthropic's tool-use schema (https://docs.anthropic.com/en/docs/build-with-claude/tool-use).
 * Enclaw's runtime exposes the tool to the LLM with this exact shape;
 * the handler runs server-side in a sandbox.
 */
export interface SkillPayload {
  toolSchema: {
    name: string;
    description: string;
    input_schema: {
      type: "object";
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
  /** Permission scope strings the tenant must have to invoke this skill. */
  requiredScopes?: string[];
  /** Free-form runtime hints — timeout, retry policy, etc. */
  runtime?: {
    timeoutMs?: number;
    retries?: number;
  };
  category?: string;
}

// ── Integration ────────────────────────────────────────────────

/**
 * An integration listing describes a connector to an external service.
 * Install creates a *placeholder* on the customer's tenant; they then
 * supply credentials in Settings → Integrations. The payload tells
 * Enclaw which integration `type` to register and what actions to
 * allow by default.
 */
export interface IntegrationPayload {
  /** Matches the values in apps/api/.../integrations.types.ts (slack, teams, telegram, jira, …). */
  type: string;
  /** Human-readable default name; tenant can rename. */
  defaultName?: string;
  /** Actions whitelisted on install — tenant admin can narrow. */
  allowedActions?: string[];
  /** Auth shape — surfaced in the install UI so the user knows what they need. */
  authRequirements?: {
    fields: { name: string; label: string; secret?: boolean; description?: string }[];
  };
}

// ── Agent template ─────────────────────────────────────────────

export interface AgentTemplatePayload {
  /** Markdown identity / persona prompt — pre-pended to every conversation. */
  identityMd: string;
  modelProvider?: "anthropic" | "openai" | "azure_openai" | "google" | "deepseek" | "ollama" | "bedrock" | "custom";
  modelId?: string;
  modelConfig?: Record<string, unknown>;
  /** Skills bundled with the agent — refs by source + slug. */
  includedSkills?: { source: "builtin" | "marketplace" | "cli"; name: string; sourceId?: string }[];
  /** Integration types the agent needs. The installer flags any missing on the tenant. */
  requiredIntegrations?: string[];
  /** Free-form default config for the agent runtime. */
  defaultConfig?: Record<string, unknown>;
  icon?: string;
  category?: "support" | "engineering" | "marketing" | "hr" | "operations" | "research" | "general";
}

// ── Workflow template ──────────────────────────────────────────

export interface WorkflowStep {
  id: string;
  name: string;
  /** One of "agent" | "skill" | "http" | "sleep" | "if" — see workflow docs for the full list. */
  type: string;
  inputs?: Record<string, unknown>;
  /** ID of the next step, or null to end. Conditional steps branch in `inputs`. */
  next?: string | null;
}

export interface WorkflowTemplatePayload {
  description?: string;
  steps: WorkflowStep[];
  /** Variables declared on the workflow trigger. */
  variables?: { name: string; type: "string" | "number" | "boolean" | "object" | "array"; required?: boolean }[];
  category?: string;
  timeoutMs?: number;
}

// ── Squad template ─────────────────────────────────────────────

export interface SquadTemplatePayload {
  description?: string;
  /**
   * Agents that make up the squad — refs by their template slug. The
   * installer clones the agent_templates rows during install.
   */
  agents: { templateSlug: string; role?: string; isLeader?: boolean }[];
  /** How members coordinate — see squad-runtime docs. */
  coordination?: "round_robin" | "delegation" | "consensus" | "leader_routed";
  requiredSkills?: string[];
  requiredIntegrations?: string[];
  category?: string;
}

// ── Listing envelope ───────────────────────────────────────────

/**
 * The full envelope you POST to /api/marketplace/listings + .../versions.
 * The SDK's `publish()` helper takes this and runs the 3-call sequence.
 */
export interface ListingDraft<K extends MarketplaceKind = MarketplaceKind> {
  kind: K;
  slug: string;
  title: string;
  summary?: string;
  readmeMd?: string;
  iconUrl?: string;
  tags?: string[];
  version: string;
  changelogMd?: string;
  payload:
    K extends "skill" ? SkillPayload
    : K extends "integration" ? IntegrationPayload
    : K extends "agent_template" ? AgentTemplatePayload
    : K extends "workflow_template" ? WorkflowTemplatePayload
    : K extends "squad_template" ? SquadTemplatePayload
    : Record<string, unknown>;
}
