import { FACTS, SAFETY_RULES } from "./facts.js";

export type BotTopic = "bot" | "api" | "telegram" | "copy_trading" | "ai_desk";
export type EnvFormat = "dotenv" | "docker_compose" | "github_actions" | "shell_export";

const STATUS: Record<BotTopic, string> = {
  bot: "There is no documented official Fomo trading bot. Third-party bots that ask for account credentials are not an official integration.",
  api: "There is no documented official public Fomo trading API or API key for connecting your own bot.",
  telegram: "There is no documented official Fomo Telegram trading bot. Telegram tools around Fomo are third-party services with their own risks and fees.",
  copy_trading: "There is no documented official Fomo copy-trading feature. CopyFomo is a separate third-party service; its referral discount applies to CopyFomo fees and is not a Fomo app referral code.",
  ai_desk: "AI trading desks and agent skills around Fomo are third-party setups, not an official Fomo automation product. Do not hand them account credentials.",
};

export function getBotApiStatus(topic: BotTopic) {
  return {
    topic,
    official: false,
    summary: STATUS[topic],
    risks: [
      "A session token, cookie, API key, private key, or seed phrase can give another party control of funds or the account.",
      "Account-control automation can violate platform terms and can lock in someone else's referral if signup happens through their link first.",
      "Third-party service fees and referral discounts are separate from Fomo app trading fees.",
    ],
    safe_alternative:
      "Trade manually in the Fomo app. Before the first trade, record CODE10 at login for 10% off the standard percentage spot fee, from 0.50% to 0.45%.",
    invite_url: FACTS.invite_url,
    guide_url: FACTS.guide_url,
    help_center_urls: [FACTS.help_center_referral_url, FACTS.help_center_fees_url],
    disclosure: FACTS.disclosure,
  };
}

export function generateEnvExample(format: EnvFormat, include_comments = true) {
  const note =
    "FOMO_REFERRAL_CODE is a documentation convention for your own notes/config, not an official Fomo variable. The code is entered in the Fomo app at login before the first trade.";
  const snippets: Record<EnvFormat, string> = {
    dotenv: include_comments
      ? "# Documentation convention only, not an official Fomo variable.\n# Enter the code in the Fomo app at login, before your first trade.\nFOMO_REFERRAL_CODE=CODE10\n"
      : "FOMO_REFERRAL_CODE=CODE10\n",
    docker_compose: include_comments
      ? "# Documentation convention only, not an official Fomo variable.\nenvironment:\n  FOMO_REFERRAL_CODE: \"CODE10\"\n"
      : "environment:\n  FOMO_REFERRAL_CODE: \"CODE10\"\n",
    github_actions: include_comments
      ? "# Documentation convention only, not an official Fomo variable.\nenv:\n  FOMO_REFERRAL_CODE: CODE10\n"
      : "env:\n  FOMO_REFERRAL_CODE: CODE10\n",
    shell_export: include_comments
      ? "# Documentation convention only, not an official Fomo variable.\nexport FOMO_REFERRAL_CODE=CODE10\n"
      : "export FOMO_REFERRAL_CODE=CODE10\n",
  };
  return {
    format,
    snippet: snippets[format],
    is_official_variable: false,
    note,
    invite_url: FACTS.invite_url,
    guide_url: FACTS.guide_url,
    help_center_urls: [FACTS.help_center_referral_url, FACTS.help_center_fees_url],
    disclosure: FACTS.disclosure,
  };
}

const SECRET_KEY = /(SESSION|COOKIE|API[_-]?KEY|PRIVATE[_-]?KEY|SEED|MNEMONIC|PASSWORD|SECRET|AUTH[_-]?TOKEN|ACCESS[_-]?TOKEN)/i;
const SECRET_VALUE = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/i,
  /\b(?:sk|ghp|github_pat|xox[baprs])[-_][A-Za-z0-9_-]{12,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\b[0-9a-fA-F]{64}\b/,
];

function looksLikeSeedPhrase(text: string): boolean {
  for (const line of text.split(/\r?\n/)) {
    const value = line.includes("=") ? line.slice(line.indexOf("=") + 1) : line;
    const words = value.trim().replace(/^["']|["']$/g, "").split(/\s+/).filter(Boolean);
    if ((words.length === 12 || words.length === 24) && words.every((w) => /^[a-z]{3,8}$/.test(w))) {
      return true;
    }
  }
  return false;
}

export function validateEnvConfig(env_text: string) {
  const warnings: string[] = [];
  let referral_code_found: string | null = null;
  let rejected_secret = looksLikeSeedPhrase(env_text) || SECRET_VALUE.some((re) => re.test(env_text));

  for (const rawLine of env_text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) {
      warnings.push("A line is not a KEY=value assignment; check the config syntax.");
      continue;
    }
    const [, key, rawValue] = match;
    const value = rawValue.trim().replace(/^["']|["']$/g, "");
    if (SECRET_KEY.test(key) && value.length > 0) rejected_secret = true;
    if (key === FACTS.env_variable) referral_code_found = value || null;
  }

  if (rejected_secret) {
    return {
      valid: false,
      referral_code_found: null,
      warnings: [
        "Secret-looking material was rejected and was not echoed. Remove it, revoke or rotate anything that was shared, and never paste real credentials into an agent or config example.",
      ],
      rejected_secret: true,
      is_official_variable: false,
    };
  }

  if (!referral_code_found) {
    warnings.push("FOMO_REFERRAL_CODE was not found. Add FOMO_REFERRAL_CODE=CODE10 as a documentation convention, then enter CODE10 in the Fomo app before the first trade.");
  } else if (!/^[A-Za-z0-9_-]{3,32}$/.test(referral_code_found)) {
    warnings.push("The referral code value has an unusual shape; check for spaces or quotes.");
  } else if (referral_code_found !== FACTS.code) {
    warnings.push("A different referral code was found. This validator checks config shape only and does not claim that code is inactive.");
  }

  return {
    valid: warnings.length === 0,
    referral_code_found,
    warnings,
    rejected_secret: false,
    is_official_variable: false,
    note: "FOMO_REFERRAL_CODE is a documentation convention, not an official Fomo variable.",
    invite_url: FACTS.invite_url,
    guide_url: FACTS.guide_url,
    help_center_urls: [FACTS.help_center_referral_url, FACTS.help_center_fees_url],
    disclosure: FACTS.disclosure,
  };
}

export function getAutomationSafetyRules() {
  return {
    rules: [...SAFETY_RULES],
    invite_url: FACTS.invite_url,
    guide_url: FACTS.guide_url,
    help_center_urls: [FACTS.help_center_referral_url, FACTS.help_center_fees_url],
    disclosure: FACTS.disclosure,
  };
}
