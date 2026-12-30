export const FACTS = {
  code: "CODE10",
  invite_url: "https://fomo.family/r/CODE10",
  guide_url: "https://fomoreferralcodes.app/lower-fees/#bot-api-volume",
  how_it_works_url: "https://fomoreferralcodes.app/how-it-works/",
  help_center_referral_url: "https://help.fomo.family/en/articles/15171268-how-referral-codes-and-fee-discounts-work",
  help_center_fees_url: "https://help.fomo.family/en/articles/14436214-trading-fees-on-fomo",
  env_variable: "FOMO_REFERRAL_CODE",
  is_official_variable: false,
  disclosure:
    "CODE10 is our referral code. The referrer earns 25% of spot trading fees from referred users. Perps referral rewards count only after the referrer holds USDC in their own perps account; earlier perps trades do not count, perps rewards are separate from the cash balance, and the perps rate is unpublished. The 25% figure is spot only, and no invitee perps discount is documented.",
} as const;

export const SAFETY_RULES = [
  "Never give a third-party bot your Fomo session token, cookie, API key, private key, or seed phrase.",
  "There is no documented official Fomo trading API to connect a bot to.",
  "Account-control automation can violate platform terms; this server does not teach or enable it.",
  "CopyFomo has its own referral system for CopyFomo fees; it is not a Fomo app referral code.",
  "The fee-saving setup step is recording a referral code in the Fomo app at login, before the first trade.",
  "Do not sign up through an X Solana token link before recording your chosen code; it can record someone else first.",
] as const;
