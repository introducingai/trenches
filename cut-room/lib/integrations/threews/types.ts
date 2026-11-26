export type ThreeWsEmbedMode = "demo" | "casual" | "ranked";

export type ThreeWsPaymentMode = "none" | "credits" | "x402_placeholder";

export type ThreeHost = {
  agentId: string;
  displayName: string;
  avatarUrl?: string;
  voiceEnabled: boolean;
  animationHooks: boolean;
};

export type ThreeWsEmbedConfig = {
  host: ThreeHost;
  themeId: string;
  battleId?: string;
  mode: ThreeWsEmbedMode;
  paymentMode: ThreeWsPaymentMode;
};
