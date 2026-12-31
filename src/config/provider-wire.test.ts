/**
 * Wire-level contract for the provider packages the factory builds models from. The real
 * `LangChainModelFactory` (real `initChatModel` and `ChatOpenRouter`) talks to a local HTTP server
 * that speaks the Anthropic Messages and OpenAI Chat Completions formats, so LangChain upgrades are
 * checked against what the simulator and the judge rely on: tool calls (invoked and streamed in
 * slices), structured output and the `createAgent` tool loop. Nothing leaves 127.0.0.1.
 */
import { createServer, type IncomingHttpHeaders, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { type AIMessageChunk, HumanMessage } from "@langchain/core/messages";
import { createAgent, tool } from "langchain";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { SettingsSchema } from "../schemas/index.js";
import { LangChainModelFactory } from "./models.js";
import { StaticSecretsProvider } from "./secrets.js";

type Json = Record<string, unknown>;
type Recorded = { path: string; headers: IncomingHttpHeaders; body: Json };
type Reply = { kind: "tool"; name: string; args: Json } | { kind: "text"; text: string };

const KEY = "test-key-not-real";
/** Distinct per response: the agent state reducer merges messages that share an id. */
let responseCount = 0;
const SEND_ARGS = { text: "hello, world" };

/** Splits a JSON document in two so streamed tool-call arguments arrive as slices. */
function halves(value: Json): [string, string] {
	const json = JSON.stringify(value);
	const cut = Math.floor(json.length / 2);
	return [json.slice(0, cut), json.slice(cut)];
}

function decide(
	toolNames: string[],
	afterToolResult: boolean,
	wantsJson: boolean,
	args: Json,
): Reply {
	if (afterToolResult) return { kind: "text", text: "done" };
	const [name] = toolNames;
	if (name !== undefined) return { kind: "tool", name, args };
	return { kind: "text", text: wantsJson ? JSON.stringify(args) : "pong" };
}

function sse(res: ServerResponse, events: Array<[string | undefined, unknown]>): void {
	res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
	for (const [event, data] of events) {
		const payload = typeof data === "string" ? data : JSON.stringify(data);
		res.write(`${event ? `event: ${event}\n` : ""}data: ${payload}\n\n`);
	}
	res.end();
}

function json(res: ServerResponse, status: number, body: unknown): void {
	res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
}

/** First Claude API version that rejects the sampling parameters (`temperature`, `top_p`, `top_k`). */
const ANTHROPIC_NO_SAMPLING_VERSION = "2026-10-21";

/**
 * The checks the Claude API applies before it answers (platform.claude.com: API overview and the
 * 2026-10-21 migration guide), so the contract fails the way production would: the key may come as
 * `x-api-key` (legacy) or `Authorization: Bearer`, anything else is a 401; from API version
 * 2026-10-21 on, a request that sends `temperature`, `top_p` or `top_k` is a 400 on every model.
 */
function anthropicRejection(
	headers: IncomingHttpHeaders,
	body: Json,
): { status: number; type: string; message: string } | undefined {
	if (headers["x-api-key"] !== KEY && headers.authorization !== `Bearer ${KEY}`) {
		return { status: 401, type: "authentication_error", message: "invalid x-api-key" };
	}
	const version = String(headers["anthropic-version"] ?? "");
	const sampling = ["temperature", "top_p", "top_k"].filter((name) => body[name] !== undefined);
	if (version >= ANTHROPIC_NO_SAMPLING_VERSION && sampling.length > 0) {
		const message = `${sampling.join(", ")}: not supported in API version ${version}`;
		return { status: 400, type: "invalid_request_error", message };
	}
	const thinking = body.thinking as { type?: string; budget_tokens?: number } | undefined;
	const thinkingOn = thinking?.type === "enabled" || thinking?.type === "adaptive";
	const forced = ["any", "tool"].includes(String((body.tool_choice as Json | undefined)?.type));
	if (thinkingOn && forced) {
		const message = "Thinking may not be enabled when tool_choice forces tool use.";
		return { status: 400, type: "invalid_request_error", message };
	}
	const budget = thinking?.type === "enabled" ? Number(thinking.budget_tokens) : undefined;
	if (budget !== undefined && !(Number(body.max_tokens) > budget)) {
		const message = "`max_tokens` must be greater than `thinking.budget_tokens`";
		return { status: 400, type: "invalid_request_error", message };
	}
	return undefined;
}

/** A response whose `stop_reason` is a terminal failure (`refusal`, `schema_enforcement_failed`). */
function anthropicStopReason(body: Json, res: ServerResponse, stopReason: string): void {
	const base = {
		id: `msg_${++responseCount}`,
		type: "message",
		role: "assistant",
		model: body.model,
	};
	const usage = { input_tokens: 10, output_tokens: 0 };
	if (body.stream !== true) {
		json(res, 200, {
			...base,
			content: [],
			stop_reason: stopReason,
			stop_sequence: null,
			usage,
		});
		return;
	}
	sse(res, [
		[
			"message_start",
			{
				type: "message_start",
				message: { ...base, content: [], stop_reason: null, stop_sequence: null, usage },
			},
		],
		[
			"message_delta",
			{
				type: "message_delta",
				delta: { stop_reason: stopReason, stop_sequence: null },
				usage: { output_tokens: 0 },
			},
		],
		["message_stop", { type: "message_stop" }],
	]);
}

function anthropic(
	headers: IncomingHttpHeaders,
	body: Json,
	res: ServerResponse,
	args: Json,
	stopReasonOverride?: string,
	truncate = false,
): void {
	const rejection = anthropicRejection(headers, body);
	if (rejection) {
		const { status, type, message } = rejection;
		json(res, status, { type: "error", error: { type, message } });
		return;
	}
	if (stopReasonOverride) {
		anthropicStopReason(body, res, stopReasonOverride);
		return;
	}
	const tools = (body.tools as Array<{ name: string }> | undefined) ?? [];
	const messages = (body.messages as Array<{ content: unknown }> | undefined) ?? [];
	const last = messages.at(-1)?.content;
	const afterToolResult =
		Array.isArray(last) && last.some((part) => (part as Json).type === "tool_result");
	const wantsJson =
		body.output_format !== undefined ||
		(body.output_config as Json | undefined)?.format !== undefined;
	const reply = decide(
		tools.map((t) => t.name),
		afterToolResult,
		wantsJson,
		args,
	);
	const base = {
		id: `msg_${++responseCount}`,
		type: "message",
		role: "assistant",
		model: body.model,
	};
	const usage = { input_tokens: 10, output_tokens: 5 };
	const stopReason = reply.kind === "tool" ? "tool_use" : "end_turn";
	if (truncate && body.stream === true) {
		sse(res, [
			[
				"message_start",
				{
					type: "message_start",
					message: { ...base, content: [], stop_reason: null, stop_sequence: null, usage },
				},
			],
			[
				"content_block_start",
				{
					type: "content_block_start",
					index: 0,
					content_block: { type: "text", text: "" },
				},
			],
			[
				"content_block_delta",
				{
					type: "content_block_delta",
					index: 0,
					delta: { type: "text_delta", text: "partial" },
				},
			],
			["content_block_stop", { type: "content_block_stop", index: 0 }],
		]);
		return;
	}
	if (body.stream !== true) {
		const content =
			reply.kind === "tool"
				? [{ type: "tool_use", id: "toolu_1", name: reply.name, input: reply.args }]
				: [{ type: "text", text: reply.text }];
		json(res, 200, { ...base, content, stop_reason: stopReason, stop_sequence: null, usage });
		return;
	}
	const block =
		reply.kind === "tool"
			? { type: "tool_use", id: "toolu_1", name: reply.name, input: {} }
			: { type: "text", text: "" };
	const deltas =
		reply.kind === "tool"
			? halves(reply.args).map((partial_json) => ({ type: "input_json_delta", partial_json }))
			: [{ type: "text_delta", text: reply.text }];
	sse(res, [
		[
			"message_start",
			{
				type: "message_start",
				message: { ...base, content: [], stop_reason: null, stop_sequence: null, usage },
			},
		],
		["content_block_start", { type: "content_block_start", index: 0, content_block: block }],
		...deltas.map((delta): [string, unknown] => [
			"content_block_delta",
			{ type: "content_block_delta", index: 0, delta },
		]),
		["content_block_stop", { type: "content_block_stop", index: 0 }],
		[
			"message_delta",
			{
				type: "message_delta",
				delta: { stop_reason: stopReason, stop_sequence: null },
				usage: { output_tokens: 5 },
			},
		],
		["message_stop", { type: "message_stop" }],
	]);
}

function openai(body: Json, res: ServerResponse, args: Json): void {
	const tools = (body.tools as Array<{ function?: { name: string } }> | undefined) ?? [];
	const messages = (body.messages as Array<{ role: string }> | undefined) ?? [];
	const format = (body.response_format as { type?: string } | undefined)?.type;
	const reply = decide(
		tools.flatMap((t) => (t.function ? [t.function.name] : [])),
		messages.at(-1)?.role === "tool",
		format === "json_schema" || format === "json_object",
		args,
	);
	const base = { id: `chatcmpl-${++responseCount}`, created: 1, model: body.model };
	const usage = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 };
	const finish = reply.kind === "tool" ? "tool_calls" : "stop";
	if (body.stream !== true) {
		const message =
			reply.kind === "tool"
				? {
						role: "assistant",
						content: null,
						tool_calls: [
							{
								id: "call_1",
								type: "function",
								function: { name: reply.name, arguments: JSON.stringify(reply.args) },
							},
						],
					}
				: { role: "assistant", content: reply.text };
		json(res, 200, {
			...base,
			object: "chat.completion",
			choices: [{ index: 0, message, finish_reason: finish, logprobs: null }],
			usage,
		});
		return;
	}
	const chunk = (delta: Json, finishReason: string | null = null): [undefined, unknown] => [
		undefined,
		{
			...base,
			object: "chat.completion.chunk",
			choices: [{ index: 0, delta, finish_reason: finishReason, logprobs: null }],
		},
	];
	const deltas =
		reply.kind === "tool"
			? [
					chunk({
						role: "assistant",
						content: null,
						tool_calls: [
							{
								index: 0,
								id: "call_1",
								type: "function",
								function: { name: reply.name, arguments: "" },
							},
						],
					}),
					...halves(reply.args).map((slice) =>
						chunk({ tool_calls: [{ index: 0, function: { arguments: slice } }] }),
					),
				]
			: [chunk({ role: "assistant", content: reply.text })];
	const wantsUsage = (body.stream_options as Json | undefined)?.include_usage === true;
	sse(res, [
		...deltas,
		chunk({}, finish),
		...(wantsUsage
			? [
					[undefined, { ...base, object: "chat.completion.chunk", choices: [], usage }] as [
						undefined,
						unknown,
					],
				]
			: []),
		[undefined, "[DONE]"],
	]);
}

function startFakeProviders() {
	const state = {
		args: SEND_ARGS as Json,
		requests: [] as Recorded[],
		url: "",
		refuse: false,
		stopReasonOverride: undefined as string | undefined,
		truncate: false,
	};
	const server = createServer(async (req, res) => {
		const chunks: Buffer[] = [];
		for await (const chunk of req) chunks.push(chunk as Buffer);
		const text = Buffer.concat(chunks).toString("utf8");
		const body = (text ? JSON.parse(text) : {}) as Json;
		const path = req.url ?? "";
		state.requests.push({ path, headers: req.headers, body });
		if (path.endsWith("/messages")) {
			const override = state.stopReasonOverride ?? (state.refuse ? "refusal" : undefined);
			return anthropic(req.headers, body, res, state.args, override, state.truncate);
		}
		if (path.endsWith("/chat/completions")) return openai(body, res, state.args);
		json(res, 404, { error: { message: `fake provider has no route ${req.method} ${path}` } });
	});
	return {
		state,
		async start() {
			await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
			state.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		},
		stop: () => new Promise<void>((resolve) => server.close(() => resolve())),
	};
}

const fake = startFakeProviders();
beforeAll(() => fake.start());
afterAll(() => fake.stop());

const PROVIDERS = [
	{
		id: "anthropic",
		env: "ANTHROPIC_API_KEY",
		extra: (url: string): Json => ({ anthropicApiUrl: url }),
		// The Claude API takes the key in either header; which one the SDK uses is its own choice.
		auth: (h: IncomingHttpHeaders) => h["x-api-key"] ?? h.authorization,
		// API version 2026-10-21 (@anthropic-ai/sdk >= 1) removed the sampling parameters.
		temperature: "dropped",
		// Always streamed: the SDK will not wait for the profile's output limit without streaming.
		invokeStreams: true,
	},
	{
		id: "openai",
		env: "OPENAI_API_KEY",
		extra: (url: string): Json => ({ configuration: { baseURL: `${url}/v1` } }),
		auth: (h: IncomingHttpHeaders) => h.authorization,
		temperature: "sent",
		invokeStreams: false,
	},
	{
		id: "openrouter",
		env: "OPENROUTER_API_KEY",
		extra: (url: string): Json => ({ baseURL: `${url}/v1` }),
		auth: (h: IncomingHttpHeaders) => h.authorization,
		temperature: "sent",
		invokeStreams: false,
	},
	{
		id: "xai",
		env: "XAI_API_KEY",
		extra: (url: string): Json => ({ baseURL: `${url}/v1` }),
		auth: (h: IncomingHttpHeaders) => h.authorization,
		temperature: "sent",
		invokeStreams: false,
	},
] as const;

const sendMessageSchema = z.object({ text: z.string().describe("Message to send") });

describe.each(PROVIDERS)("$id provider over the wire", (provider) => {
	const build = (): Promise<BaseChatModel> =>
		new LangChainModelFactory({
			secrets: new StaticSecretsProvider({ [provider.env]: KEY }),
		}).fromRef(`${provider.id}:contract-model`, { extra: provider.extra(fake.state.url) });

	const withSendMessage = async () => {
		const model = await build();
		if (!model.bindTools) throw new Error(`${provider.id} model cannot bind tools`);
		return model.bindTools([
			{ name: "send_message", description: "Send a chat message", schema: sendMessageSchema },
		]);
	};

	it("parses a tool call from invoke and sends the key from the secrets provider", async () => {
		fake.state.args = SEND_ARGS;
		fake.state.requests.length = 0;
		const reply = await (await withSendMessage()).invoke([new HumanMessage("hi")]);
		expect(reply.tool_calls).toEqual([
			expect.objectContaining({ name: "send_message", args: SEND_ARGS }),
		]);
		const [request] = fake.state.requests;
		expect(request?.body.stream === true).toBe(provider.invokeStreams);
		expect(String(provider.auth(request?.headers ?? {}))).toContain(KEY);
	});

	it("still answers when the settings give the role a temperature", async () => {
		fake.state.args = SEND_ARGS;
		fake.state.requests.length = 0;
		const ref = `${provider.id}:contract-model`;
		const settings = SettingsSchema.parse({
			models: { simulator: ref, judge: ref },
			temperature: { judge: 0.2 },
		});
		const model = await new LangChainModelFactory({
			secrets: new StaticSecretsProvider({ [provider.env]: KEY }),
		}).forRole("judge", settings, { extra: provider.extra(fake.state.url) });
		const reply = await model.invoke([new HumanMessage("ping")]);
		expect(reply.text).toBe("pong");
		const sent = fake.state.requests[0]?.body.temperature;
		expect(sent).toBe(provider.temperature === "sent" ? 0.2 : undefined);
	});

	it("assembles a tool call whose arguments are streamed in slices", async () => {
		fake.state.args = SEND_ARGS;
		fake.state.requests.length = 0;
		let merged: AIMessageChunk | undefined;
		for await (const chunk of await (await withSendMessage()).stream([new HumanMessage("hi")])) {
			merged = merged ? merged.concat(chunk) : chunk;
		}
		expect(fake.state.requests[0]?.body.stream).toBe(true);
		expect(merged?.tool_calls).toEqual([
			expect.objectContaining({ name: "send_message", args: SEND_ARGS }),
		]);
	});

	it("returns structured output parsed against the schema", async () => {
		const verdict = { score: 0.8, reason: "polite and complete" };
		fake.state.args = verdict;
		const schema = z.object({ score: z.number(), reason: z.string() });
		const result = await (await build()).withStructuredOutput(schema).invoke("judge this");
		expect(result).toEqual(verdict);
	});

	it("runs a createAgent tool loop to completion", async () => {
		fake.state.args = SEND_ARGS;
		const sent: string[] = [];
		const sendMessage = tool(
			async ({ text }) => {
				sent.push(text);
				return "sent";
			},
			{ name: "send_message", description: "Send a chat message", schema: sendMessageSchema },
		);
		fake.state.requests.length = 0;
		const agent = createAgent({ model: await build(), tools: [sendMessage] });
		const output = await agent.invoke({ messages: [new HumanMessage("Begin the conversation.")] });
		expect(sent).toEqual([SEND_ARGS.text]);
		expect(output.messages.at(-1)?.text).toBe("done");
	});
});

/**
 * Real Claude model ids, so the factory applies what LangChain knows about them: the profile's
 * output limit (64k-128k tokens, which the SDK refuses to wait for without streaming) and which
 * models accept only adaptive thinking. The ids cover each family the provider package treats
 * differently: budget thinking (4.5/4.6), adaptive-only (Opus 4.7/4.8, Claude 5) and always-on
 * thinking (Fable).
 */
const CLAUDE_MODELS = [
	"claude-haiku-4-5",
	"claude-sonnet-4-6",
	"claude-opus-4-7",
	"claude-opus-4-8",
	"claude-haiku-5-5",
	"claude-sonnet-5-5",
	"claude-opus-5-5",
	"claude-sonnet-5-6",
	"claude-opus-5-6",
	"claude-fable-5-2",
];
const EFFORTS = [undefined, "none", "low", "max"] as const;

describe.each(CLAUDE_MODELS)("anthropic:%s through the factory", (model) => {
	const ref = `anthropic:${model}`;
	const judge = (effort: (typeof EFFORTS)[number]) =>
		new LangChainModelFactory({
			secrets: new StaticSecretsProvider({ ANTHROPIC_API_KEY: KEY }),
		}).forRole(
			"judge",
			SettingsSchema.parse({
				models: { simulator: ref, judge: ref },
				...(effort === undefined ? {} : { effort: { judge: effort } }),
			}),
			{ extra: { anthropicApiUrl: fake.state.url, maxRetries: 0 } },
		);

	it.each(EFFORTS)("effort %s: tool call, structured output and agent loop", async (effort) => {
		fake.state.requests.length = 0;
		fake.state.args = SEND_ARGS;
		const chat = await judge(effort);
		if (!chat.bindTools) throw new Error("cannot bind tools");
		const bound = chat.bindTools([
			{ name: "send_message", description: "Send a chat message", schema: sendMessageSchema },
		]);
		const reply = await bound.invoke([new HumanMessage("hi")]);
		expect(reply.tool_calls).toEqual([
			expect.objectContaining({ name: "send_message", args: SEND_ARGS }),
		]);

		const verdict = { score: 0.8, reason: "polite and complete" };
		fake.state.args = verdict;
		const schema = z.object({ score: z.number(), reason: z.string() });
		expect(await (await judge(effort)).withStructuredOutput(schema).invoke("judge")).toEqual(
			verdict,
		);

		fake.state.args = SEND_ARGS;
		const sent: string[] = [];
		const sendMessage = tool(
			async ({ text }) => {
				sent.push(text);
				return "sent";
			},
			{ name: "send_message", description: "Send a chat message", schema: sendMessageSchema },
		);
		const agent = createAgent({ model: await judge(effort), tools: [sendMessage] });
		const output = await agent.invoke({ messages: [new HumanMessage("Begin.")] });
		expect(sent).toEqual([SEND_ARGS.text]);
		expect(output.messages.at(-1)?.text).toBe("done");
	});

	it("a refused verdict fails with an error that says the model refused", async () => {
		// The judge asks for structured output; the runner turns a thrown error into an ERROR run
		// that carries the message, so the reason must be in it rather than a JSON parse failure.
		fake.state.refuse = true;
		try {
			const schema = z.object({ score: z.number(), reason: z.string() });
			const verdict = (await judge(undefined)).withStructuredOutput(schema).invoke("judge this");
			await expect(verdict).rejects.toThrow(/refus/i);
		} finally {
			fake.state.refuse = false;
		}
	});
});

describe("incomplete stream detection (requireFinishSignal)", () => {
	it("rejects an Anthropic stream that ends without a stop reason when requireFinishSignal is enabled", async () => {
		fake.state.truncate = true;
		try {
			const model = await new LangChainModelFactory({
				secrets: new StaticSecretsProvider({ ANTHROPIC_API_KEY: KEY }),
			}).fromRef("anthropic:claude-sonnet-5-5", {
				extra: {
					anthropicApiUrl: fake.state.url,
					maxRetries: 0,
					requireFinishSignal: true,
				},
			});
			await expect(model.invoke([new HumanMessage("hi")])).rejects.toThrow(
				/finish|stop|incomplete/i,
			);
		} finally {
			fake.state.truncate = false;
		}
	});
});

describe("structured output schema_enforcement_failed", () => {
	it("rejects an Anthropic structured-output call when the API stops with schema_enforcement_failed", async () => {
		fake.state.stopReasonOverride = "schema_enforcement_failed";
		try {
			const model = await new LangChainModelFactory({
				secrets: new StaticSecretsProvider({ ANTHROPIC_API_KEY: KEY }),
			}).fromRef("anthropic:claude-sonnet-5-6", {
				extra: { anthropicApiUrl: fake.state.url, maxRetries: 0 },
			});
			const schema = z.object({ score: z.number(), reason: z.string() });
			await expect(model.withStructuredOutput(schema).invoke("judge this")).rejects.toThrow(
				/schema_enforcement_failed/i,
			);
		} finally {
			fake.state.stopReasonOverride = undefined;
		}
	});
});
