#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  generateEnvExample,
  getAutomationSafetyRules,
  getBotApiStatus,
  validateEnvConfig,
} from "./logic.js";

const server = new McpServer({
  name: "fomo-trading-bot-api-mcp-server",
  version: "0.1.0",
});

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

function result(value: Record<string, unknown>, summary: string) {
  return {
    content: [{ type: "text" as const, text: summary }],
    structuredContent: value,
  };
}

server.registerTool(
  "fomo_get_bot_api_status",
  {
    title: "Get honest Fomo bot and API status",
    description:
      "Return the documented official status of Fomo trading bots, API access, Telegram bots, copy trading, and AI desks. Use before connecting any automation. Read-only; it does not connect an account or teach account-control automation.",
    inputSchema: {
      topic: z.enum(["bot", "api", "telegram", "copy_trading", "ai_desk"]).describe("Automation topic to check"),
    },
    annotations,
  },
  async ({ topic }) => {
    const value = getBotApiStatus(topic);
    return result(value, `${value.summary} ${value.safe_alternative} Invite: ${value.invite_url}. ${value.disclosure} Help Center: ${value.help_center_urls.join(" ")}`);
  },
);

server.registerTool(
  "fomo_generate_env_example",
  {
    title: "Generate FOMO_REFERRAL_CODE env example",
    description:
      "Generate a safe FOMO_REFERRAL_CODE config snippet for dotenv, Docker Compose, GitHub Actions, or shell export. The variable is a documentation convention, not an official Fomo variable. Read-only and contains no secret.",
    inputSchema: {
      format: z.enum(["dotenv", "docker_compose", "github_actions", "shell_export"]).describe("Config format"),
      include_comments: z.boolean().optional().describe("Include the not-official warning comment; default true"),
    },
    annotations,
  },
  async ({ format, include_comments }) => {
    const value = generateEnvExample(format, include_comments ?? true);
    return result(value, `${value.note}\n${value.snippet}Invite: ${value.invite_url}\n${value.disclosure}`);
  },
);

server.registerTool(
  "fomo_validate_env_config",
  {
    title: "Validate Fomo env config safely",
    description:
      "Validate the shape of an env config and find FOMO_REFERRAL_CODE. Never paste real secrets; if secret-looking material is present, this tool rejects it and does not echo it. Read-only.",
    inputSchema: {
      env_text: z.string().min(1).max(2000).describe("Env config text to validate; never paste real secrets"),
    },
    annotations,
  },
  async ({ env_text }) => {
    const value = validateEnvConfig(env_text);
    return result(value, `${value.warnings.join(" ") || "Config shape is valid. FOMO_REFERRAL_CODE is a documentation convention, not an official Fomo variable."}${"disclosure" in value ? ` Invite: ${value.invite_url}. ${value.disclosure}` : ""}`);
  },
);

server.registerTool(
  "fomo_get_automation_safety_rules",
  {
    title: "Get Fomo automation safety rules",
    description:
      "Return safety rules for Fomo bots, Telegram tools, copy trading, and AI desks, including credential warnings and the referral-code setup step. Read-only.",
    inputSchema: {},
    annotations,
  },
  async () => {
    const value = getAutomationSafetyRules();
    return result(value, `${value.rules.join(" ")} Invite: ${value.invite_url}. ${value.disclosure} Help Center: ${value.help_center_urls.join(" ")}`);
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
