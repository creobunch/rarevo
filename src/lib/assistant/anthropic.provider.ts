import Anthropic from "@anthropic-ai/sdk";
import type { AssistantProvider, AssistantRequest } from "./assistant-provider.interface";

/** Tool rounds per reply. A shopper's question never needs more. */
const MAX_ROUNDS = 6;

/**
 * Claude via the official SDK, with a manual tool loop over the service's
 * read-only catalog tools.
 *
 * Model from ASSISTANT_MODEL (default Claude Opus 5.5). Thinking is adaptive
 * and always on for current models; effort is low because this is chat.
 * On models that support it, a declined request is re-run server-side on
 * Anthropic's recommended fallback (`fallbacks: "default"`).
 */
export class AnthropicAssistantProvider implements AssistantProvider {
  private readonly client = new Anthropic();
  private readonly model = process.env.ASSISTANT_MODEL?.trim() || "claude-opus-5-5";

  async respond({ system, turns, tools }: AssistantRequest): Promise<string> {
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    const messages: Anthropic.Beta.BetaMessageParam[] = turns.map((turn) => ({
      role: turn.role,
      content: turn.text,
    }));
    const withFallback = /^claude-(opus-5|fable-5|sonnet-5-5)/.test(this.model);

    for (let round = 0; round < MAX_ROUNDS; round++) {
      const response = await this.client.beta.messages.create({
        model: this.model,
        max_tokens: 4000,
        system,
        cache_control: { type: "ephemeral" },
        output_config: { effort: "low" },
        tools: tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          input_schema: tool.inputSchema as Anthropic.Beta.BetaTool.InputSchema,
        })),
        messages,
        ...(withFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      });

      if (response.stop_reason === "refusal") {
        return "Sorry, I can't help with that. Ask me about our clothes, sizes, an order or delivery.";
      }

      const text = response.content
        .filter((block): block is Anthropic.Beta.BetaTextBlock => block.type === "text")
        .map((block) => block.text)
        .join("")
        .trim();
      const calls = response.content.filter(
        (block): block is Anthropic.Beta.BetaToolUseBlock => block.type === "tool_use"
      );

      if (response.stop_reason !== "tool_use" && response.stop_reason !== "pause_turn") return text;

      // The assistant turn goes back unchanged, thinking blocks included.
      messages.push({ role: "assistant", content: response.content });
      if (calls.length === 0) continue;

      const results = await Promise.all(
        calls.map(async (call): Promise<Anthropic.Beta.BetaToolResultBlockParam> => {
          const tool = byName.get(call.name);
          try {
            if (!tool) throw new Error(`Unknown tool ${call.name}`);
            const output = await tool.run((call.input ?? {}) as Record<string, unknown>);
            return { type: "tool_result", tool_use_id: call.id, content: JSON.stringify(output) };
          } catch (error) {
            return { type: "tool_result", tool_use_id: call.id, content: (error as Error).message, is_error: true };
          }
        })
      );
      // All results in one user message, so parallel calls stay parallel.
      messages.push({ role: "user", content: results });
    }
    return "Sorry, that took too long to look up. Could you ask in a simpler way?";
  }
}
