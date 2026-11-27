import type { AssistantProvider } from "./assistant-provider.interface";
import { AnthropicAssistantProvider } from "./anthropic.provider";

let provider: AssistantProvider | null | undefined;

/**
 * The configured assistant, or null when the store has not turned it on.
 *
 * Opt-in: ASSISTANT_PROVIDER=anthropic plus ANTHROPIC_API_KEY. A store
 * without them simply has no chat widget; nothing is faked.
 */
export function getAssistantProvider(): AssistantProvider | null {
  if (provider !== undefined) return provider;
  const name = process.env.ASSISTANT_PROVIDER?.trim().toLowerCase();
  if (name === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("ASSISTANT_PROVIDER=anthropic requires ANTHROPIC_API_KEY");
    provider = new AnthropicAssistantProvider();
  } else {
    if (name) throw new Error(`Unknown ASSISTANT_PROVIDER "${name}"`);
    provider = null;
  }
  return provider;
}

export function isAssistantEnabled(): boolean {
  return process.env.ASSISTANT_PROVIDER?.trim().toLowerCase() === "anthropic" && Boolean(process.env.ANTHROPIC_API_KEY);
}
