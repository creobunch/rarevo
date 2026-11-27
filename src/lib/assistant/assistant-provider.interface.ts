/**
 * Shopping assistant: the storefront chat that helps a shopper find a
 * product. The service owns the prompt and the catalog tools; a provider
 * only runs the model conversation (AGENTS.md: service, provider interface,
 * provider implementation).
 */

/** One visible chat turn. Only text crosses the browser boundary. */
export interface AssistantTurn {
  role: "user" | "assistant";
  text: string;
}

/** A read-only tool the model may call. Input arrives untrusted. */
export interface AssistantTool {
  name: string;
  description: string;
  /** JSON Schema for the input object. */
  inputSchema: Record<string, unknown>;
  run(input: Record<string, unknown>): Promise<unknown>;
}

export interface AssistantRequest {
  system: string;
  turns: AssistantTurn[];
  tools: AssistantTool[];
}

export interface AssistantProvider {
  /** The assistant's reply text. Throws on provider failure. */
  respond(request: AssistantRequest): Promise<string>;
}
