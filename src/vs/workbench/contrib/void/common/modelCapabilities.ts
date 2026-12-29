/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { capabilitiesOfModelsDevFacts, ModelsDevFactsOfModel } from './modelsDev.js';
import { FeatureName, ModelSelectionOptions, OverridesOfModel, SettingsOfProvider } from './voidSettingsTypes.js';
import { BuiltinProviderName, builtinProviderNameOf, ProviderName } from './providerNames.js';
import { LLMUsage } from './sendLLMMessageTypes.js';





export const defaultProviderSettings = {
	anthropic: {
		apiKey: '',
	},
	openAI: {
		apiKey: '',
	},
	deepseek: {
		apiKey: '',
	},
	ollama: {
		endpoint: 'http://127.0.0.1:11434',
	},
	vLLM: {
		endpoint: 'http://localhost:8000',
	},
	openRouter: {
		apiKey: '',
	},
	openAICompatible: {
		endpoint: '',
		apiKey: '',
		headersJSON: '{}', // default to {}
	},
	gemini: {
		apiKey: '',
	},
	groq: {
		apiKey: '',
	},
	xAI: {
		apiKey: '',
	},
	mistral: {
		apiKey: '',
	},
	lmStudio: {
		endpoint: 'http://localhost:1234',
	},
	mlx: {
		endpoint: 'http://127.0.0.1:8080',
	},
	liteLLM: { // https://docs.litellm.ai/docs/providers/openai_compatible
		endpoint: '',
	},
	googleVertex: { // google https://cloud.google.com/vertex-ai/generative-ai/docs/multimodal/call-vertex-using-openai-library
		region: 'us-west2',
		project: '',
	},
	microsoftAzure: { // microsoft Azure Foundry
		project: '', // really 'resource'
		apiKey: '',
		azureApiVersion: '2024-05-01-preview',
	},
	awsBedrock: {
		apiKey: '',
		region: 'us-east-1', // add region setting
		endpoint: '', // optionally allow overriding default
	},

} as const




// the models whose capabilities Kodia's catalog has (below); the tests and the weekly model check go through them all
export const catalogModelsOfProvider = {
	openAI: [ // https://platform.openai.com/docs/models
		'gpt-6-astra',
		'gpt-6.1-sol',
		'gpt-6-sol',
		'gpt-6-luna',
		'gpt-5.6', // alias → gpt-5.6-sol
		'gpt-5.6-terra',
		'gpt-5.6-luna',
		'gpt-5.5',
		'gpt-5.4',
		'gpt-5.4-mini',
	],
	anthropic: [ // https://docs.anthropic.com/en/docs/about-claude/models/overview
		'claude-fable-5-2',
		'claude-fable-5-1',
		'claude-opus-5-5',
		'claude-opus-5',
		'claude-sonnet-5-5',
		'claude-sonnet-5',
		'claude-haiku-5-5',
		'claude-haiku-4-5',
		'claude-fable-5',
		'claude-opus-4-8',
		'claude-opus-4-7',
		'claude-opus-4-6',
		'claude-sonnet-4-6',
	],
	xAI: [ // https://docs.x.ai/developers/models
		'grok-4.7',
		'grok-4.6',
		'grok-4.5',
		'grok-build-0.1',
		'grok-4.3',
		'grok-4.20-0309-reasoning',
		'grok-4.20-0309-non-reasoning',
		'grok-4.20-multi-agent-0309',
	],
	gemini: [ // https://ai.google.dev/gemini-api/docs/models/gemini
		'gemini-3.8-flash',
		'gemini-3.6-flash',
		'gemini-3.5-flash-lite',
		'gemini-3.1-pro-preview',
	],
	deepseek: [ // https://api-docs.deepseek.com/quick_start/pricing
		'deepseek-flash', // DeepSeek-V4.1-Flash, which also serves the retired deepseek-v4-flash's requests
		'deepseek-v4-pro',
	],
	ollama: [ // autodetected
	],
	vLLM: [ // autodetected
	],
	lmStudio: [], // autodetected
	mlx: [], // autodetected — mlx_lm.server
	openRouter: [ // https://openrouter.ai/models — one model per provider
		'anthropic/claude-fable-5.1',
		'google/gemini-3.8-flash',
		'openai/gpt-6-astra',
		'x-ai/grok-4.7',
		'qwen/qwen3.8-27b',
		'deepseek/deepseek-v4.1-flash',
		'z-ai/glm-5.3',
	],
	groq: [ // https://console.groq.com/docs/models
		'openai/gpt-oss-120b',
		'openai/gpt-oss-20b',
		'qwen/qwen3.8-27b',
	],
	mistral: [ // https://docs.mistral.ai/getting-started/models/models_overview/
		'zai-glm-5-3',
		'mistral-large-4',
		'mistral-large-latest',
		'mistral-medium-latest',
		'mistral-small-latest',
		'codestral-latest',
		'ministral-14b-latest',
		'ministral-8b-latest',
		'ministral-3b-latest',
	],
	openAICompatible: [], // fallback
	googleVertex: [],
	microsoftAzure: [],
	awsBedrock: [],
	liteLLM: [],


} as const satisfies Record<BuiltinProviderName, string[]>

// Kodia: the one model a provider's section has before its list of models is read, its most recent. The others come
// from the provider's API (providerModels.ts), switched off, with their capabilities from the catalog
export const defaultModelsOfProvider = {
	openAI: ['gpt-6.1-sol'],
	anthropic: ['claude-sonnet-5-5'],
	xAI: ['grok-4.7'],
	gemini: ['gemini-3.8-flash'],
	deepseek: ['deepseek-flash'],
	ollama: [],
	vLLM: [],
	lmStudio: [],
	mlx: [],
	openRouter: ['x-ai/grok-4.7'],
	groq: ['qwen/qwen3.8-27b'],
	mistral: ['mistral-large-4'],
	openAICompatible: [],
	googleVertex: [],
	microsoftAzure: [],
	awsBedrock: [],
	liteLLM: [],
} as const satisfies { [providerName in BuiltinProviderName]: typeof catalogModelsOfProvider[providerName][number][] }



export type VoidStaticModelInfo = { // not stateful
	// Kodia uses the information below to know how to handle each model.
	// for some examples, see openAIModelOptions and anthropicModelOptions (below).

	contextWindow: number; // input tokens
	reservedOutputTokenSpace: number | null; // reserve this much space in the context window for output, defaults to 4096 if null

	supportsSystemMessage: false | 'system-role' | 'developer-role' | 'separated'; // typically you should use 'system-role'. 'separated' means the system message is passed as a separate field (e.g. anthropic)
	specialToolFormat?: 'openai-style' | 'anthropic-style' | 'gemini-style', // typically you should use 'openai-style'. null means "can't call tools by default", and asks the LLM to output XML in agent mode
	supportsFIM: boolean; // whether the model was specifically designed for autocomplete or "FIM" ("fill-in-middle" format)
	supportsVision?: boolean; // whether the model accepts images in user messages. Defaults to false: images are left out (with a note) rather than risking an API error
	supportsPDF?: boolean; // whether the model reads PDFs sent as documents (Anthropic document blocks, OpenAI file parts, Gemini inline data). Defaults to false
	supportsPredictedOutputs?: boolean; // whether the model accepts a `prediction` of its output (OpenAI-compatible), which speeds up rewrites that mostly repeat the original code. Defaults to false

	additionalOpenAIPayload?: { [key: string]: string } // additional payload in the message body for requests that are openai-compatible (ollama, vllm, openai, openrouter, etc)

	// reasoning options
	reasoningCapabilities: false | {
		readonly supportsReasoning: true; // for clarity, this must be true if anything below is specified
		readonly canTurnOffReasoning: boolean; // whether or not the user can disable reasoning mode (false if the model only supports reasoning)
		readonly canIOReasoning: boolean; // whether or not the model actually outputs reasoning (eg o1 lets us control reasoning but not output it)
		readonly reasoningReservedOutputTokenSpace?: number; // overrides normal reservedOutputTokenSpace
		readonly reasoningSlider?:
		| undefined
		| { type: 'budget_slider'; min: number; max: number; default: number } // anthropic supports this (reasoning budget)
		| { type: 'effort_slider'; values: string[]; default: string } // openai-compatible supports this (reasoning effort)
		| { type: 'adaptive' } // model decides how much to think (e.g. anthropic adaptive thinking); no user-facing budget/effort control

		// if it's open source and specifically outputs think tags, put the think tags here and we'll parse them out (e.g. ollama)
		readonly openSourceThinkTags?: [string, string];

		// the only other field related to reasoning is "providerReasoningIOSettings", which varies by provider.
	};


	// --- below is just informative, not used in sending / receiving, cannot be customized in settings ---
	cost: {
		input: number;
		output: number;
		cache_read?: number;
		cache_write?: number;
	}
	downloadable: false | {
		sizeGb: number | 'not-known'
	}
}
// if you change the above type, remember to update the Settings link



export const modelOverrideKeys = [
	'contextWindow',
	'reservedOutputTokenSpace',
	'supportsSystemMessage',
	'specialToolFormat',
	'supportsFIM',
	'supportsVision',
	'supportsPDF',
	'supportsPredictedOutputs',
	'reasoningCapabilities',
	'additionalOpenAIPayload'
] as const

export type ModelOverrides = Pick<
	VoidStaticModelInfo,
	(typeof modelOverrideKeys)[number]
>

/**
 * A model's overrides as they are stored. `specialToolFormat: null` means "no native tool calling": the model is
 * taught the XML format instead. (JSON has no `undefined`, and a missing key means "keep Kodia's default".)
 */
export type StoredModelOverrides = Partial<Omit<ModelOverrides, 'specialToolFormat'>> & { specialToolFormat?: ModelOverrides['specialToolFormat'] | null }

/** The stored overrides as capabilities: `specialToolFormat: null` becomes "no native tool format". */
export const overridesAsCapabilities = (overrides: StoredModelOverrides | undefined): Partial<ModelOverrides> | undefined => {
	if (!overrides || overrides.specialToolFormat !== null) return overrides as Partial<ModelOverrides> | undefined
	return { ...overrides, specialToolFormat: undefined }
}




type ProviderReasoningIOSettings = {
	// include this in payload to get reasoning
	input?: { includeInPayload?: (reasoningState: SendableReasoningInfo) => null | { [key: string]: unknown }, };
	// nameOfFieldInDelta: reasoning output is in response.choices[0].delta[deltaReasoningField]
	// needsManualParse: whether we must manually parse out the <think> tags
	output?:
	| { nameOfFieldInDelta?: string, needsManualParse?: undefined, }
	| { nameOfFieldInDelta?: undefined, needsManualParse?: true, };
}

type VoidStaticProviderInfo = { // doesn't change (not stateful)
	providerReasoningIOSettings?: ProviderReasoningIOSettings; // input/output settings around thinking (allowed to be empty) - only applied if the model supports reasoning output
	modelOptions: { [key: string]: VoidStaticModelInfo };
	modelOptionsFallback: (modelName: string, fallbackKnownValues?: Partial<VoidStaticModelInfo>) => (VoidStaticModelInfo & { modelName: string, recognizedModelName: string }) | null;
}



const defaultModelOptions = {
	contextWindow: 4_096,
	reservedOutputTokenSpace: 4_096,
	cost: { input: 0, output: 0 },
	downloadable: false,
	supportsSystemMessage: false,
	supportsFIM: false,
	reasoningCapabilities: false,
} as const satisfies VoidStaticModelInfo

// Kodia: the open-weight families local servers (Ollama, LM Studio, vLLM, MLX) and gateways serve, recognized from the
// model's name by extensiveModelOptionsFallback below. Context windows are the model's own, as Ollama's library lists
// them (https://ollama.com/library/<family>); a server that reports the window it loaded a model with wins over them.
const qwen35Options = { // Qwen 3.5, 3.6 and 3.8: text and images, tools, thinking on by default — https://ollama.com/library/qwen3.8
	supportsFIM: false,
	specialToolFormat: 'openai-style',
	supportsSystemMessage: 'system-role',
	reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: true, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
	contextWindow: 262_144, reservedOutputTokenSpace: 32_768,
} as const satisfies Partial<VoidStaticModelInfo>

const llama31Options = { // Llama 3.1, 3.2 and 3.3: 128K, tools — https://ollama.com/library/llama3.1
	supportsFIM: false,
	specialToolFormat: 'openai-style',
	supportsSystemMessage: 'system-role',
	reasoningCapabilities: false,
	contextWindow: 131_072, reservedOutputTokenSpace: 4_096,
} as const satisfies Partial<VoidStaticModelInfo>

const mistralSmall31Options = { // Mistral Small 3.1 and 3.2 (24B): 128K, text and images, tools, no reasoning — https://ollama.com/library/mistral-small3.2
	supportsFIM: false,
	specialToolFormat: 'openai-style',
	supportsSystemMessage: 'system-role',
	reasoningCapabilities: false,
	contextWindow: 131_072, reservedOutputTokenSpace: 8_192,
} as const satisfies Partial<VoidStaticModelInfo>

const openSourceModelOptions_assumingOAICompat = {
	'deepseekR1': { // DeepSeek-R1 and its distills (deepseek-r1:1.5b to 70b): 128K, tools as Ollama lists them — https://ollama.com/library/deepseek-r1
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: false, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
		contextWindow: 131_072, reservedOutputTokenSpace: 8_192,
	},
	'gpt-oss': { // gpt-oss 20B and 120B: tools, reasoning effort low / medium (default) / high — https://ollama.com/library/gpt-oss
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: false, canIOReasoning: false, reasoningSlider: { type: 'effort_slider', values: ['low', 'medium', 'high'], default: 'medium' } },
		contextWindow: 131_072, reservedOutputTokenSpace: 32_768,
	},
	'deepseekCoderV3': {
		supportsFIM: false,
		supportsSystemMessage: false, // unstable
		reasoningCapabilities: false,
		contextWindow: 32_000, reservedOutputTokenSpace: 4_096,
	},
	'deepseekCoderV2': {
		supportsFIM: false,
		supportsSystemMessage: false, // unstable
		reasoningCapabilities: false,
		contextWindow: 32_000, reservedOutputTokenSpace: 4_096,
	},
	'codestral': {
		supportsFIM: true,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 32_000, reservedOutputTokenSpace: 4_096,
	},
	'devstral': {
		supportsFIM: false,
		specialToolFormat: 'openai-style', // Devstral is designed for agentic tool use
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 256_000, reservedOutputTokenSpace: 8_192,
	},
	'devstral-small-2': { // Devstral Small 2 (24B): text and images, tools — https://ollama.com/library/devstral-small-2
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 262_144, reservedOutputTokenSpace: 8_192,
	},
	// Mistral's open models as local servers name them; the API's names (mistral-small-latest...) are Mistral's own models below
	'mistral-7b': { // Mistral 7B (Ollama's mistral): 32K, tools — https://ollama.com/library/mistral
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 32_768, reservedOutputTokenSpace: 4_096,
	},
	'mistral-nemo': { // Mistral NeMo 12B: 128K, tools — https://ollama.com/library/mistral-nemo
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 131_072, reservedOutputTokenSpace: 4_096,
	},
	'mistral-small3.1': mistralSmall31Options,
	'mistral-small3.2': mistralSmall31Options,
	'openhands-lm-32b': { // https://www.all-hands.dev/blog/introducing-openhands-lm-32b----a-strong-open-coding-agent-model
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false, // built on qwen 2.5 32B instruct
		contextWindow: 128_000, reservedOutputTokenSpace: 4_096
	},

	// phi
	'phi4': { // Phi-4 14B: 16K, no tools, no reasoning — https://ollama.com/library/phi4
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 16_384, reservedOutputTokenSpace: 4_096,
	},
	'phi4-mini': { // Phi-4-mini 3.8B: 128K, tools — https://ollama.com/library/phi4-mini
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 131_072, reservedOutputTokenSpace: 4_096,
	},
	'phi4-reasoning': { // Phi-4-reasoning 14B: 32K, always thinks — https://ollama.com/library/phi4-reasoning
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: false, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
		contextWindow: 32_768, reservedOutputTokenSpace: 8_192,
	},

	// gemma
	'gemma': { // Gemma 1 and 2: 8K — https://ollama.com/library/gemma2
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 8_192, reservedOutputTokenSpace: 4_096,
	},
	'gemma3': { // Gemma 3: 128K (32K for 1B and 270M), no tools — https://ollama.com/library/gemma3
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 131_072, reservedOutputTokenSpace: 8_192,
	},
	'gemma3n': { // Gemma 3n (E2B, E4B): 32K — https://ollama.com/library/gemma3n
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 32_768, reservedOutputTokenSpace: 4_096,
	},
	// Gemma 4: text and images, tools; 128K for E2B and E4B, 256K from 12B up. Its thinking mode is the server's to
	// switch (Ollama renders Gemma 4's own control tokens), so Kodia offers no reasoning toggle for it
	'gemma4': { // https://ollama.com/library/gemma4
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 131_072, reservedOutputTokenSpace: 8_192,
	},
	// llama 4 https://ai.meta.com/blog/llama-4-multimodal-intelligence/
	'llama4-scout': {
		supportsFIM: false,
		supportsVision: true,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 10_000_000, reservedOutputTokenSpace: 4_096,
	},
	'llama4-maverick': {
		supportsFIM: false,
		supportsVision: true,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 10_000_000, reservedOutputTokenSpace: 4_096,
	},

	// llama 3
	'llama3': { // Llama 3 (8B, 70B): 8K, no tools — https://ollama.com/library/llama3
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 8_192, reservedOutputTokenSpace: 4_096,
	},
	'llama3.1': llama31Options,
	'llama3.2': llama31Options,
	'llama3.3': llama31Options,
	// qwen
	'qwen2.5': { // Qwen 2 and 2.5: 32K, tools — https://ollama.com/library/qwen2.5
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 32_768, reservedOutputTokenSpace: 4_096,
	},
	'qwen2.5coder': { // fill-in-the-middle and tools — https://ollama.com/library/qwen2.5-coder
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 32_768, reservedOutputTokenSpace: 4_096,
	},
	// Qwen3-Coder (30B, 480B) and Qwen3-Coder-Next: 256K, tools, no thinking. Ollama serves it with no fill-in-the-middle template, so no FIM
	'qwen3-coder': { // https://ollama.com/library/qwen3-coder
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 262_144, reservedOutputTokenSpace: 32_768,
	},
	'qwen3.5': qwen35Options,
	'qwen3.6': qwen35Options,
	'qwen3.8': qwen35Options,
	'qwq': {
		supportsFIM: false, // no FIM, yes reasoning
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: false, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
		contextWindow: 128_000, reservedOutputTokenSpace: 8_192,
	},
	'qwen3': { // Qwen3: 40K (256K for the 2507 4B and 30B), tools, thinking — https://ollama.com/library/qwen3
		supportsFIM: false, // replaces QwQ
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: true, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
		contextWindow: 40_960, reservedOutputTokenSpace: 8_192,
	},
	// GLM 4.5 to 4.7, Air and Flash included (128K to 200K): tools, thinking — https://ollama.com/library/glm-4.7-flash
	'glm-4.7': {
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: true, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
		contextWindow: 131_072, reservedOutputTokenSpace: 16_384,
	},
	// FIM only
	'starcoder2': {
		supportsFIM: true,
		supportsSystemMessage: false,
		reasoningCapabilities: false,
		contextWindow: 128_000, reservedOutputTokenSpace: 8_192,

	},
	'codegemma:2b': {
		supportsFIM: true,
		supportsSystemMessage: false,
		reasoningCapabilities: false,
		contextWindow: 128_000, reservedOutputTokenSpace: 8_192,

	},
	'quasar': { // openrouter/quasar-alpha
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
		contextWindow: 1_000_000, reservedOutputTokenSpace: 32_000,
	}
} as const satisfies { [s: string]: Partial<VoidStaticModelInfo> }




// Whether an unlisted model accepts images, from its name (lowercase). The fallbacks below group models by family, and
// families mix vision and text-only models (Mistral Large 3 vs a local mistral:7b, gemma3:27b vs gemma3:1b), so the
// family's flag can't be inherited. Covers the multimodal cloud families and the vision models local servers serve
// (Ollama, LM Studio, vLLM...): llava, qwen2.5vl, llama3.2-vision, gemma3, llama4, minicpm-v...
export const looksLikeVisionModel = (lower: string): boolean => {
	if (/claude|gemini|grok-?[4-9]|gpt-?(4o|4\.1|[5-9])/.test(lower)) return true
	if (/vision|llava|moondream|minicpm-v|internvl|pixtral|llama-?4|scout|maverick/.test(lower)) return true
	if (/vl(?=$|[-_.:\d])/.test(lower)) return true // qwen2.5vl, qwen3-vl, kimi-vl
	if (/qwen-?3\.[5-9]/.test(lower)) return true // Qwen 3.5 and up read images at every size (qwen3-8b is Qwen3 8B, text-only)
	if (/devstral-?small-?2/.test(lower)) return true
	if (/glm-?\d+(\.\d+)?v/.test(lower)) return true // glm-4.5v
	if (/gemma-?[34]/.test(lower)) return !/(^|[-_.:])(270m|1b)($|[-_.:])/.test(lower) // gemma3:1b and 270m are text-only
	if (/mistral-small-?3\.[12]|mistral-(medium|large)-(3|4|2512|26)|ministral-3/.test(lower)) return true
	return false
}

// keep modelName, but use the fallback's defaults
const extensiveModelOptionsFallback: VoidStaticProviderInfo['modelOptionsFallback'] = (modelName, fallbackKnownValues) => {

	const lower = modelName.toLowerCase()

	const toFallback = <T extends { [s: string]: Omit<VoidStaticModelInfo, 'cost' | 'downloadable'> },>(obj: T, recognizedModelName: string & keyof T)
		: VoidStaticModelInfo & { modelName: string, recognizedModelName: string } => {

		const opts = obj[recognizedModelName]
		const supportsSystemMessage = opts.supportsSystemMessage === 'separated'
			? 'system-role'
			: opts.supportsSystemMessage

		return {
			recognizedModelName,
			modelName,
			...opts,
			supportsSystemMessage: supportsSystemMessage,
			supportsVision: looksLikeVisionModel(lower),
			// Mistral and xAI read PDFs only through their own APIs (document_url chunks, Files + Responses), which other
			// providers serving their models don't offer
			...(obj === (mistralModelOptions as unknown) || obj === (xAIModelOptions as unknown) ? { supportsPDF: false } : {}),
			cost: { input: 0, output: 0 },
			downloadable: false,
			...fallbackKnownValues
		};
	}

	// Google serves 3.7 Flash's requests with 3.8 Flash, and 3.5 Flash's with 3.6 Flash
	if (lower.includes('gemini') && (lower.includes('3.8') || lower.includes('3.7'))) return toFallback(geminiModelOptions, 'gemini-3.8-flash')
	if (lower.includes('gemini') && lower.includes('3.6')) return toFallback(geminiModelOptions, 'gemini-3.6-flash')
	if (lower.includes('gemini') && lower.includes('3.5')) {
		if (lower.includes('lite')) return toFallback(geminiModelOptions, 'gemini-3.5-flash-lite')
		return toFallback(geminiModelOptions, 'gemini-3.6-flash')
	}
	if (lower.includes('gemini') && (lower.includes('3.1') || lower.includes('gemini-3'))) {
		if (lower.includes('lite')) return toFallback(geminiModelOptions, 'gemini-3.5-flash-lite')
		if (lower.includes('pro')) return toFallback(geminiModelOptions, 'gemini-3.1-pro-preview')
		return toFallback(geminiModelOptions, 'gemini-3.8-flash')
	}
	// Gemini 1 and 2, which Kodia no longer offers: their replacements
	if (lower.includes('gemini') && (lower.includes('2.5') || lower.includes('2-5') || lower.includes('2.0') || lower.includes('1.5'))) {
		if (lower.includes('flash-lite') || lower.includes('flash_lite')) return toFallback(geminiModelOptions, 'gemini-3.5-flash-lite')
		if (lower.includes('flash')) return toFallback(geminiModelOptions, 'gemini-3.6-flash')
		return toFallback(geminiModelOptions, 'gemini-3.1-pro-preview')
	}
	if (lower.includes('gemini')) return toFallback(geminiModelOptions, 'gemini-3.8-flash')

	if (lower.includes('fable-5-2') || lower.includes('fable-5.2') || lower.includes('fable5.2')) return toFallback(anthropicModelOptions, 'claude-fable-5-2')
	if (lower.includes('fable-5-1') || lower.includes('fable-5.1') || lower.includes('fable5.1')) return toFallback(anthropicModelOptions, 'claude-fable-5-1')
	if (lower.includes('mythos-5-1') || lower.includes('mythos-5.1') || lower.includes('mythos5.1')) return toFallback(anthropicModelOptions, 'claude-mythos-5-1')
	if (lower.includes('claude-3-7') || lower.includes('claude-3.7')) return toFallback(anthropicModelOptions, 'claude-sonnet-5-5')
	if (lower.includes('claude-3-5') || lower.includes('claude-3.5')) return toFallback(anthropicModelOptions, 'claude-sonnet-4-6')
	if (lower.includes('fable-5') || lower.includes('fable5')) return toFallback(anthropicModelOptions, 'claude-fable-5')
	if (lower.includes('opus-5-5') || lower.includes('opus-5.5') || lower.includes('opus5.5')) return toFallback(anthropicModelOptions, 'claude-opus-5-5')
	if (lower.includes('opus-5') || lower.includes('opus5')) return toFallback(anthropicModelOptions, 'claude-opus-5')
	if (lower.includes('opus-4-8') || lower.includes('opus-4.8')) return toFallback(anthropicModelOptions, 'claude-opus-4-8')
	if (lower.includes('sonnet-5-5') || lower.includes('sonnet-5.5') || lower.includes('sonnet5.5')) return toFallback(anthropicModelOptions, 'claude-sonnet-5-5')
	if (lower.includes('sonnet-5') || lower.includes('sonnet5')) return toFallback(anthropicModelOptions, 'claude-sonnet-5')
	if (lower.includes('opus-4-7') || lower.includes('opus-4.7')) return toFallback(anthropicModelOptions, 'claude-opus-4-7')
	if (lower.includes('sonnet-4-6') || lower.includes('sonnet-4.6')) return toFallback(anthropicModelOptions, 'claude-sonnet-4-6')
	if (lower.includes('haiku-5-5') || lower.includes('haiku-5.5') || lower.includes('haiku5.5')) return toFallback(anthropicModelOptions, 'claude-haiku-5-5')
	if (lower.includes('haiku-4-5') || lower.includes('haiku-4.5')) return toFallback(anthropicModelOptions, 'claude-haiku-4-5')
	if (lower.includes('opus-4-6') || lower.includes('opus-4.6')) return toFallback(anthropicModelOptions, 'claude-opus-4-6')
	if (lower.includes('sonnet-4-5') || lower.includes('sonnet-4.5')) return toFallback(anthropicModelOptions, 'claude-sonnet-5-5')
	if (lower.includes('claude')) return toFallback(anthropicModelOptions, 'claude-sonnet-4-6')

	if (lower.includes('grok-4.20') || lower.includes('grok4.20') || lower.includes('grok-4-20')) {
		if (lower.includes('multi-agent') || lower.includes('multi_agent')) return toFallback(xAIModelOptions, 'grok-4.20-multi-agent-0309')
		if (lower.includes('non-reasoning') || lower.includes('non_reasoning')) return toFallback(xAIModelOptions, 'grok-4.20-0309-non-reasoning')
		return toFallback(xAIModelOptions, 'grok-4.20-0309-reasoning')
	}
	if (lower.includes('grok-build') || lower.includes('grok_build')) return toFallback(xAIModelOptions, 'grok-build-0.1')
	if (lower.includes('grok-4.7') || lower.includes('grok4.7')) return toFallback(xAIModelOptions, 'grok-4.7')
	if (lower.includes('grok-4.6') || lower.includes('grok4.6')) return toFallback(xAIModelOptions, 'grok-4.6')
	if (lower.includes('grok-4.5') || lower.includes('grok4.5')) return toFallback(xAIModelOptions, 'grok-4.5')
	if (lower.includes('grok-4.3') || lower.includes('grok4.3')) return toFallback(xAIModelOptions, 'grok-4.3')
	if (lower.includes('grok-4') || lower.includes('grok4')) return toFallback(xAIModelOptions, 'grok-4.7')
	if (lower.includes('grok2') || lower.includes('grok-2') || lower.includes('grok-3') || lower.includes('grok3')) return toFallback(xAIModelOptions, 'grok-4.7')
	if (lower.includes('grok')) return toFallback(xAIModelOptions, 'grok-4.7')

	// DeepSeek-R1 and its distills, which local servers serve (deepseek-r1:8b, DeepSeek-R1-Distill-Qwen-7B), are not V4
	if (lower.includes('deepseek') && /\br1\b/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'deepseekR1')
	if (lower.includes('deepseek') && (lower.includes('v4-pro') || lower.includes('v4_pro'))) return toFallback(deepseekModelOptions, 'deepseek-v4-pro')
	if (lower.includes('deepseek') && (lower.includes('v4-flash') || lower.includes('v4_flash') || lower.includes('v4.1') || lower.includes('flash'))) return toFallback(deepseekModelOptions, 'deepseek-flash')
	if (lower.includes('deepseek')) return toFallback(deepseekModelOptions, 'deepseek-flash')

	// gpt-oss before the GPT names below, which are OpenAI's API models
	if (lower.includes('gpt-oss') || lower.includes('gpt_oss')) return toFallback(openSourceModelOptions_assumingOAICompat, 'gpt-oss')

	// Ollama writes llama3.3, Hugging Face Llama-3.3: the most specific first, as llama3.x contains llama3
	const llama3 = /llama-?3\.([123])/.exec(lower)
	if (llama3) return toFallback(openSourceModelOptions_assumingOAICompat, `llama3.${llama3[1] as '1' | '2' | '3'}`)
	if (/llama-?3/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'llama3')
	if (lower.includes('maverick')) return toFallback(openSourceModelOptions_assumingOAICompat, 'llama4-maverick')
	if (lower.includes('scout')) return toFallback(openSourceModelOptions_assumingOAICompat, 'llama4-scout')
	if (lower.includes('llama')) return toFallback(openSourceModelOptions_assumingOAICompat, 'llama4-scout')

	if (lower.includes('qwen') && lower.includes('coder')) {
		if (/qwen-?2(\.5)?/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'qwen2.5coder')
		return toFallback(openSourceModelOptions_assumingOAICompat, 'qwen3-coder') // qwen3-coder, qwen3-coder-next
	}
	// a dot, not a dash: qwen3-8b is Qwen3 8B
	const qwen35 = /qwen-?3\.([5-9])/.exec(lower)
	if (qwen35) return toFallback(openSourceModelOptions_assumingOAICompat, qwen35[1] === '5' ? 'qwen3.5' : qwen35[1] === '6' ? 'qwen3.6' : 'qwen3.8')
	if (/qwen-?2(\.5)?([^\d]|$)/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'qwen2.5')
	if (lower.includes('qwen') && lower.includes('3')) return toFallback(openSourceModelOptions_assumingOAICompat, 'qwen3')
	if (lower.includes('qwen')) return toFallback(openSourceModelOptions_assumingOAICompat, 'qwen3')
	if (lower.includes('qwq')) { return toFallback(openSourceModelOptions_assumingOAICompat, 'qwq') }
	if (/phi-?4/.test(lower)) {
		if (lower.includes('reasoning')) return toFallback(openSourceModelOptions_assumingOAICompat, 'phi4-reasoning')
		if (lower.includes('mini')) return toFallback(openSourceModelOptions_assumingOAICompat, 'phi4-mini')
		return toFallback(openSourceModelOptions_assumingOAICompat, 'phi4')
	}

	if (lower.includes('codestral')) return toFallback(openSourceModelOptions_assumingOAICompat, 'codestral')
	if (/devstral-?small-?2/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'devstral-small-2')
	if (lower.includes('devstral')) return toFallback(openSourceModelOptions_assumingOAICompat, 'devstral')
	if (/glm-?4\.[5-9]/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'glm-4.7')
	if (lower.includes('glm')) return toFallback(mistralModelOptions, 'zai-glm-5-3')

	// Mistral's open models under the names local servers give them, before the API's mistral-small, -large...
	if (lower.includes('mistral-nemo') || lower.includes('mistral_nemo')) return toFallback(openSourceModelOptions_assumingOAICompat, 'mistral-nemo')
	const mistralSmall3 = /mistral-small-?3\.([12])/.exec(lower)
	if (mistralSmall3) return toFallback(openSourceModelOptions_assumingOAICompat, mistralSmall3[1] === '1' ? 'mistral-small3.1' : 'mistral-small3.2')
	if (/(^|\/)mistral(:|$)|mistral-7b/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'mistral-7b')

	if (lower.includes('ministral')) return toFallback(mistralModelOptions, 'ministral-8b-latest')
	if (lower.includes('mistral') && (lower.includes('large-4') || lower.includes('large-26'))) return toFallback(mistralModelOptions, 'mistral-large-4')
	if (lower.includes('mistral') && lower.includes('medium')) return toFallback(mistralModelOptions, 'mistral-medium-latest')
	if (lower.includes('mistral') && lower.includes('small')) return toFallback(mistralModelOptions, 'mistral-small-latest')
	if (lower.includes('mistral')) return toFallback(mistralModelOptions, 'mistral-large-latest')

	if (/gemma-?4/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'gemma4')
	if (/gemma-?3n/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'gemma3n')
	if (/gemma-?3/.test(lower)) return toFallback(openSourceModelOptions_assumingOAICompat, 'gemma3')
	if (lower.includes('gemma')) return toFallback(openSourceModelOptions_assumingOAICompat, 'gemma')

	if (lower.includes('starcoder2')) return toFallback(openSourceModelOptions_assumingOAICompat, 'starcoder2')

	if (lower.includes('openhands')) return toFallback(openSourceModelOptions_assumingOAICompat, 'openhands-lm-32b') // max output uncler

	if (lower.includes('quasar') || lower.includes('quaser')) return toFallback(openSourceModelOptions_assumingOAICompat, 'quasar')

	if (lower.includes('gpt') && (lower.includes('astra') || lower.includes('gpt-6') || lower.includes('gpt6'))) {
		if (lower.includes('6.1') || lower.includes('6-1')) return toFallback(openAIModelOptions, 'gpt-6.1-sol')
		if (lower.includes('luna')) return toFallback(openAIModelOptions, 'gpt-6-luna')
		if (lower.includes('sol')) return toFallback(openAIModelOptions, 'gpt-6-sol')
		return toFallback(openAIModelOptions, 'gpt-6-astra')
	}
	if (lower.includes('gpt') && lower.includes('5.6')) {
		if (lower.includes('terra')) return toFallback(openAIModelOptions, 'gpt-5.6-terra')
		if (lower.includes('luna')) return toFallback(openAIModelOptions, 'gpt-5.6-luna')
		return toFallback(openAIModelOptions, 'gpt-5.6')
	}
	if (lower.includes('gpt') && lower.includes('5.5')) return toFallback(openAIModelOptions, 'gpt-5.5')
	if (lower.includes('gpt') && lower.includes('5.4') && lower.includes('nano')) return toFallback(openAIModelOptions, 'gpt-6-luna')
	if (lower.includes('gpt') && lower.includes('5.4') && lower.includes('mini')) return toFallback(openAIModelOptions, 'gpt-5.4-mini')
	if (lower.includes('gpt') && lower.includes('5.4')) return toFallback(openAIModelOptions, 'gpt-5.4')

	if (Object.keys(openSourceModelOptions_assumingOAICompat).map(k => k.toLowerCase()).includes(lower))
		return toFallback(openSourceModelOptions_assumingOAICompat, lower as keyof typeof openSourceModelOptions_assumingOAICompat)

	return null
}






// ---------------- ANTHROPIC ----------------
// max_tokens is the model's full output limit (reservedOutputTokenSpace), which leaves room for the
// thinking budget on top of the answer; the budget must stay below it.
const anthropicThinkingCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: true,
	canIOReasoning: true,
	reasoningSlider: { type: 'budget_slider' as const, min: 1024, max: 8192, default: 1024 },
}

// Adaptive-thinking models (Fable 5.1/5, Mythos 5.1, Opus 5.5/5/4.8/4.7, Sonnet 5.5/5/4.6): thinking is always on
// and the model decides how much to think; `output_config.effort` steers how hard it works. They reject
// `thinking: { type: 'enabled', budget_tokens }` with a 400, so we send `thinking: { type: 'adaptive' }` plus the
// effort (see anthropicSettings below). Defaults to 'high', recommended for coding — Opus 5.5's own default is
// 'medium'. Changing the effort mid-thread restarts the prompt cache of the conversation.
// https://platform.claude.com/docs/en/build-with-claude/effort
const anthropicAdaptiveThinkingCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: true,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high', 'xhigh', 'max'], default: 'high' },
}

// Sonnet 4.6 has no 'xhigh' level (it arrived with Opus 4.7)
const anthropicAdaptiveThinkingCapabilities_noXHigh = {
	...anthropicAdaptiveThinkingCapabilities,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high', 'max'], default: 'high' },
}

// Claude API features only some models accept: sending them to the others is a 400. Keyed by catalog name.
export const anthropicModelFeatures = {
	// `thinking.display` defaults to "omitted" on these: without "summarized", the reasoning comes back empty
	summarizedThinkingDisplay: new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-mythos-5-1', 'claude-fable-5', 'claude-opus-5-5', 'claude-opus-5', 'claude-opus-4-8', 'claude-opus-4-7', 'claude-sonnet-5-5', 'claude-sonnet-5', 'claude-haiku-5-5']),
	// These check that nothing before a replayed thinking block changed (system prompt, tools, earlier messages);
	// accounts created since 2026-08-31 get a 400 otherwise, and every account on Fable 5.2. `drop_block` makes the
	// API drop those blocks instead. https://platform.claude.com/docs/en/build-with-claude/extended-thinking
	thinkingBlockBinding: new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']),
	// These accept `role: "system"` messages inside `messages`, after the cached history
	midConversationSystemMessages: new Set(['claude-fable-5-2', 'claude-fable-5-1', 'claude-mythos-5-1', 'claude-fable-5', 'claude-opus-5-5', 'claude-opus-5', 'claude-opus-4-8', 'claude-sonnet-5-5', 'claude-haiku-5-5']),
} as const

const anthropicModelOptions = {
	'claude-fable-5-2': { // https://platform.claude.com/docs/en/about-claude/models/overview — Fable 5.1's API, cheaper
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 8.00, cache_read: 0.20, cache_write: 10.00, output: 40.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-fable-5-1': { // https://platform.claude.com/docs/en/models/fable-5-1/overview
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 10.00, cache_read: 0.25, cache_write: 12.50, output: 50.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-mythos-5-1': { // invite-only (Project Glasswing) — same specs as Fable 5.1
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 10.00, cache_read: 0.25, cache_write: 12.50, output: 50.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-fable-5': { // https://docs.anthropic.com/en/docs/about-claude/models/overview
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 10.00, cache_read: 1.00, cache_write: 12.50, output: 50.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-opus-5-5': { // https://docs.anthropic.com/en/docs/about-claude/models/overview — adaptive, default effort medium
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 4.00, cache_read: 0.20, cache_write: 5.00, output: 20.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-opus-5': { // https://docs.anthropic.com/en/docs/about-claude/models/overview — same price as Opus 4.8
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 5.00, cache_read: 0.50, cache_write: 6.25, output: 25.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-opus-4-8': { // https://docs.anthropic.com/en/docs/about-claude/models/overview
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 5.00, cache_read: 0.50, cache_write: 6.25, output: 25.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-opus-4-7': {
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 5.00, cache_read: 0.50, cache_write: 6.25, output: 25.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-sonnet-5-5': { // https://platform.claude.com/docs/en/models/sonnet-5-5/overview — adaptive, default effort high
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 2.00, cache_read: 0.10, cache_write: 2.50, output: 10.00 }, // cache reads at 5% of input, half of Sonnet 5's
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-sonnet-5': {
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 2.00, cache_read: 0.20, cache_write: 2.50, output: 10.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-sonnet-4-6': {
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 3.00, cache_read: 0.30, cache_write: 3.75, output: 15.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities_noXHigh,
	},
	'claude-haiku-5-5': { // https://platform.claude.com/docs/en/about-claude/pricing — adaptive, default effort medium
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		// prompts up to 100K tokens; longer ones cost 5x (input $0.50, cache reads $0.05, cache writes $0.625, output $2.50)
		cost: { input: 0.10, cache_read: 0.01, cache_write: 0.125, output: 0.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicAdaptiveThinkingCapabilities,
	},
	'claude-haiku-4-5': {
		contextWindow: 200_000,
		reservedOutputTokenSpace: 64_000,
		cost: { input: 1.00, cache_read: 0.10, cache_write: 1.25, output: 5.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicThinkingCapabilities,
	},
	'claude-opus-4-6': {
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 5.00, cache_read: 0.50, cache_write: 6.25, output: 25.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'anthropic-style',
		supportsSystemMessage: 'separated',
		reasoningCapabilities: anthropicThinkingCapabilities,
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }

const anthropicSettings: VoidStaticProviderInfo = {
	providerReasoningIOSettings: {
		input: {
			includeInPayload: (reasoningInfo) => {
				if (!reasoningInfo?.isReasoningEnabled) return null

				if (reasoningInfo.type === 'adaptive') {
					return { thinking: { type: 'adaptive' } }
				}
				if (reasoningInfo.type === 'effort_slider_value') { // adaptive thinking, steered by effort
					return { thinking: { type: 'adaptive' }, output_config: { effort: reasoningInfo.reasoningEffort } }
				}
				if (reasoningInfo.type === 'budget_slider_value') {
					return { thinking: { type: 'enabled', budget_tokens: reasoningInfo.reasoningBudget } }
				}
				return null
			}
		},
	},
	modelOptions: anthropicModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof anthropicModelOptions | null = null
		if (lower.includes('fable-5-2') || lower.includes('fable-5.2') || lower.includes('fable5.2')) fallbackName = 'claude-fable-5-2'
		else if (lower.includes('fable-5-1') || lower.includes('fable-5.1') || lower.includes('fable5.1')) fallbackName = 'claude-fable-5-1'
		else if (lower.includes('mythos-5-1') || lower.includes('mythos-5.1') || lower.includes('mythos5.1')) fallbackName = 'claude-mythos-5-1'
		else if (lower.includes('fable-5') || lower.includes('fable5')) fallbackName = 'claude-fable-5'
		else if (lower.includes('opus-5-5') || lower.includes('opus-5.5') || lower.includes('opus5.5')) fallbackName = 'claude-opus-5-5'
		else if (lower.includes('opus-5') || lower.includes('opus5')) fallbackName = 'claude-opus-5'
		else if (lower.includes('opus-4-8') || lower.includes('opus-4.8')) fallbackName = 'claude-opus-4-8'
		else if (lower.includes('sonnet-5-5') || lower.includes('sonnet-5.5') || lower.includes('sonnet5.5')) fallbackName = 'claude-sonnet-5-5'
		else if (lower.includes('sonnet-5') || lower.includes('sonnet5')) fallbackName = 'claude-sonnet-5'
		else if (lower.includes('opus-4-7') || lower.includes('opus-4.7')) fallbackName = 'claude-opus-4-7'
		else if (lower.includes('sonnet-4-6') || lower.includes('sonnet-4.6')) fallbackName = 'claude-sonnet-4-6'
		else if (lower.includes('haiku-5-5') || lower.includes('haiku-5.5') || lower.includes('haiku5.5')) fallbackName = 'claude-haiku-5-5'
		else if (lower.includes('haiku-4-5') || lower.includes('haiku-4.5')) fallbackName = 'claude-haiku-4-5'
		else if (lower.includes('opus-4-6') || lower.includes('opus-4.6')) fallbackName = 'claude-opus-4-6'
		// Sonnet 4.5 (retires on 2026-11-30) and Sonnet 3.7: Anthropic's replacement
		else if (lower.includes('sonnet-4-5') || lower.includes('sonnet-4.5') || lower.includes('claude-3-7-sonnet')) fallbackName = 'claude-sonnet-5-5'
		else if (lower.includes('claude-3-5-sonnet') || lower.includes('claude-3-5-haiku') || lower.includes('claude-3-opus') || lower.includes('claude-3-sonnet')) fallbackName = 'claude-sonnet-4-6'
		else if (lower.includes('claude-4-opus') || lower.includes('claude-opus-4')) fallbackName = 'claude-opus-4-8'
		else if (lower.includes('claude-4-sonnet') || lower.includes('claude-sonnet-4')) fallbackName = 'claude-sonnet-4-6'
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...anthropicModelOptions[fallbackName] }
		return null
	},
}


// ---------------- OPENAI ----------------
const openAIReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high'], default: 'low' },
}

// GPT-5.6 family: none / low / medium (default) / high / xhigh / max — https://developers.openai.com/api/docs/guides/latest-model
const openAI56ReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['none', 'low', 'medium', 'high', 'xhigh', 'max'], default: 'medium' },
}

// GPT-6 Astra: low / medium / high / xhigh / max (no "none") — https://developers.openai.com/api/docs/models/gpt-6-astra
const openAI6ReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high', 'xhigh', 'max'], default: 'medium' },
}

// GPT-6 Sol / Luna: none / low / medium (default) / high / xhigh / max — https://developers.openai.com/api/docs/models/gpt-6-sol
const openAI6SolLunaReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['none', 'low', 'medium', 'high', 'xhigh', 'max'], default: 'medium' },
}

const openAIModelOptions = { // https://platform.openai.com/docs/pricing
	'gpt-6-astra': { // flagship — https://developers.openai.com/api/docs/models/gpt-6-astra
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 10.00, output: 50.00, cache_read: 1.00, cache_write: 12.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAI6ReasoningEffortCapabilities,
	},
	'gpt-6.1-sol': { // upgrade to GPT-6 Sol — https://developers.openai.com/api/docs/models/gpt-6.1-sol
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 2.00, output: 10.00, cache_read: 0.10 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		// low / medium (default) / high / xhigh / max — 'none' and 'minimal' are rejected, same set as Astra
		reasoningCapabilities: openAI6ReasoningEffortCapabilities,
	},
	'gpt-6-sol': { // coding / agents — https://developers.openai.com/api/docs/models/gpt-6-sol
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 2.00, output: 10.00, cache_read: 0.20, cache_write: 2.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAI6SolLunaReasoningEffortCapabilities,
	},
	'gpt-6-luna': { // high-volume — https://developers.openai.com/api/docs/models/gpt-6-luna
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 0.10, output: 0.50, cache_read: 0.01, cache_write: 0.125 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAI6SolLunaReasoningEffortCapabilities,
	},
	'gpt-5.6': { // alias → gpt-5.6-sol (flagship of the 5.6 family) — https://developers.openai.com/api/docs/models
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 4.00, output: 20.00, cache_read: 0.40 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAI56ReasoningEffortCapabilities,
	},
	'gpt-5.6-terra': { // balanced tier — https://developers.openai.com/api/docs/models/gpt-5.6-terra
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 2.00, output: 12.00, cache_read: 0.20 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAI56ReasoningEffortCapabilities,
	},
	'gpt-5.6-luna': { // cost-optimized tier — https://developers.openai.com/api/docs/models/gpt-5.6-luna
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 0.20, output: 1.20, cache_read: 0.02 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAI56ReasoningEffortCapabilities,
	},
	'gpt-5.5': { // https://developers.openai.com/api/docs/models/gpt-5.5
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 5.00, output: 30.00, cache_read: 0.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAIReasoningEffortCapabilities,
	},
	'gpt-5.4': { // https://developers.openai.com/api/docs/models/gpt-5.4
		contextWindow: 1_050_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 2.50, output: 15.00, cache_read: 0.25 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAIReasoningEffortCapabilities,
	},
	'gpt-5.4-mini': { // https://developers.openai.com/api/docs/models/gpt-5.4-mini
		contextWindow: 400_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 0.75, output: 4.50, cache_read: 0.075 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'developer-role',
		reasoningCapabilities: openAIReasoningEffortCapabilities,
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }


// https://platform.openai.com/docs/guides/reasoning?api-mode=chat
const openAICompatIncludeInPayloadReasoning = (reasoningInfo: SendableReasoningInfo) => {
	if (!reasoningInfo?.isReasoningEnabled) return null
	if (reasoningInfo.type === 'effort_slider_value') {
		return { reasoning_effort: reasoningInfo.reasoningEffort }
	}
	return null

}

// Mistral reasoning control, sent as a raw body field through the OpenAI-compatible gateway (no Mistral SDK needed).
// Only mistral-small / mistral-medium carry the effort slider, so reasoning_effort ('none' | 'high') is emitted
// for them alone. The non-reasoning models produce no slider value → nothing is
// sent, which avoids the "reasoning_effort is not enabled for this model" 400 those models return.
const mistralIncludeInPayloadReasoning = (reasoningInfo: SendableReasoningInfo) => {
	if (reasoningInfo?.type === 'effort_slider_value') {
		return { reasoning_effort: reasoningInfo.reasoningEffort }
	}
	return null
}

const openAISettings: VoidStaticProviderInfo = {
	modelOptions: openAIModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof openAIModelOptions | null = null
		if (lower.includes('gpt-6') || lower.includes('gpt6') || lower.includes('astra')) {
			if (lower.includes('6.1') || lower.includes('6-1')) fallbackName = 'gpt-6.1-sol'
			else if (lower.includes('luna')) fallbackName = 'gpt-6-luna'
			else if (lower.includes('sol')) fallbackName = 'gpt-6-sol'
			else fallbackName = 'gpt-6-astra'
		}
		else if (lower.includes('gpt-5.6') || lower.includes('gpt5.6')) {
			if (lower.includes('terra')) fallbackName = 'gpt-5.6-terra'
			else if (lower.includes('luna')) fallbackName = 'gpt-5.6-luna'
			else fallbackName = 'gpt-5.6'
		}
		else if (lower.includes('gpt-5.5') || lower.includes('gpt5.5')) fallbackName = 'gpt-5.5'
		else if (lower.includes('gpt-5.4') || lower.includes('gpt5.4')) {
			if (lower.includes('nano')) fallbackName = 'gpt-6-luna' // GPT-5.4 nano retires on 2027-04-01: OpenAI's replacement
			else if (lower.includes('mini')) fallbackName = 'gpt-5.4-mini'
			else fallbackName = 'gpt-5.4'
		}
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...openAIModelOptions[fallbackName] }
		return null
	},
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
	},
}

// ---------------- XAI ----------------
const xAIReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'high'], default: 'low' },
}

// grok-4.5: low / medium / high (default). grok-4.6 / 4.7 add xhigh. Reasoning cannot be disabled.
const xAI45ReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high'], default: 'high' },
}

const xAI46ReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high', 'xhigh'], default: 'high' },
}

const xAIModelOptions = {
	// https://docs.x.ai/docs/guides/reasoning#reasoning
	// https://docs.x.ai/developers/models
	'grok-4.7': { // https://docs.x.ai/developers/models/grok-4.7
		contextWindow: 500_000,
		reservedOutputTokenSpace: null,
		cost: { input: 2.00, cache_read: 0.50, output: 6.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: xAI46ReasoningEffortCapabilities,
	},
	'grok-4.6': { // https://docs.x.ai/developers/models/grok-4.6
		contextWindow: 500_000,
		reservedOutputTokenSpace: null,
		cost: { input: 2.00, cache_read: 0.50, output: 6.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: xAI46ReasoningEffortCapabilities,
	},
	'grok-4.5': { // https://docs.x.ai/developers/models/grok-4.5
		contextWindow: 500_000,
		reservedOutputTokenSpace: null,
		cost: { input: 2.00, cache_read: 0.30, output: 6.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: xAI45ReasoningEffortCapabilities,
	},
	'grok-build-0.1': { // https://docs.x.ai/developers/models/grok-build-0.1
		contextWindow: 256_000,
		reservedOutputTokenSpace: null,
		cost: { input: 1.00, cache_read: 0.20, output: 2.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		// Coding/agentic model. It reasons, but xAI's reasoning guide does not list it as
		// accepting reasoning_effort, so no slider (sending it would 400).
		reasoningCapabilities: {
			supportsReasoning: true as const,
			canTurnOffReasoning: false,
			canIOReasoning: false,
		},
	},
	'grok-4.3': { // https://docs.x.ai/developers/models/grok-4.3
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: null,
		cost: { input: 1.25, cache_read: 0.20, output: 2.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: xAIReasoningEffortCapabilities,
	},
	'grok-4.20-0309-reasoning': { // https://docs.x.ai/developers/models/grok-4.20-0309-reasoning
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: null,
		cost: { input: 1.25, output: 2.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: { ...xAIReasoningEffortCapabilities, canTurnOffReasoning: false },
	},
	'grok-4.20-0309-non-reasoning': {
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: null,
		cost: { input: 1.25, output: 2.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: false,
	},
	'grok-4.20-multi-agent-0309': { // https://docs.x.ai/docs/models
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: null,
		cost: { input: 1.25, output: 2.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true, // uploaded to xAI's Files API and sent through its Responses API (sendLLMMessage.impl.ts)
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: { ...xAIReasoningEffortCapabilities, canTurnOffReasoning: false },
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }

const xAISettings: VoidStaticProviderInfo = {
	modelOptions: xAIModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof xAIModelOptions | null = null
		if (lower.includes('grok-4.20') || lower.includes('grok4.20')) {
			if (lower.includes('multi-agent') || lower.includes('multi_agent')) fallbackName = 'grok-4.20-multi-agent-0309'
			else if (lower.includes('non-reasoning') || lower.includes('non_reasoning')) fallbackName = 'grok-4.20-0309-non-reasoning'
			else fallbackName = 'grok-4.20-0309-reasoning'
		}
		else if (lower.includes('grok-build') || lower.includes('grok_build')) fallbackName = 'grok-build-0.1'
		else if (lower.includes('grok-4.7') || lower.includes('grok4.7')) fallbackName = 'grok-4.7'
		else if (lower.includes('grok-4.6') || lower.includes('grok4.6')) fallbackName = 'grok-4.6'
		else if (lower.includes('grok-4.5') || lower.includes('grok4.5')) fallbackName = 'grok-4.5'
		else if (lower.includes('grok-4.3') || lower.includes('grok4.3')) fallbackName = 'grok-4.3'
		else if (lower.includes('grok-4') || lower.includes('grok4')) fallbackName = 'grok-4.7'
		else if (lower.includes('grok-2') || lower.includes('grok-3')) fallbackName = 'grok-4.7'
		else if (lower.includes('grok')) fallbackName = 'grok-4.7'
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...xAIModelOptions[fallbackName] }
		return null
	},
	// same implementation as openai
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
	},
}


// ---------------- GEMINI ----------------
// Gemini 3.8 Flash uses thinking_level (LOW/MEDIUM/HIGH); thinking_budget is rejected.
// MINIMAL / thinking-off is unsupported. https://ai.google.dev/gemini-api/docs/generate-content/thinking
const gemini38ReasoningCapabilities = {
	supportsReasoning: true as const,
	canTurnOffReasoning: false,
	canIOReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'medium', 'high'], default: 'medium' },
	reasoningReservedOutputTokenSpace: 8192,
}

const geminiModelOptions = { // https://ai.google.dev/gemini-api/docs/pricing
	'gemini-3.8-flash': { // https://blog.google/innovation-and-ai/models-and-research/gemini-models/3-8-flash-and-3-8-flash-cyber/
		contextWindow: 1_048_576,
		reservedOutputTokenSpace: 65_536,
		cost: { input: 0.75, cache_read: 0.075, output: 3.75 }, // through 2026-12-31; doubles on 2027-01-01
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		supportsSystemMessage: 'separated',
		specialToolFormat: 'gemini-style',
		reasoningCapabilities: gemini38ReasoningCapabilities,
	},
	'gemini-3.6-flash': { // https://ai.google.dev/gemini-api/docs/models/gemini-3.6-flash
		contextWindow: 1_048_576,
		reservedOutputTokenSpace: 65_536,
		cost: { input: 0.75, cache_read: 0.075, output: 3.75 }, // through 2026-12-31; doubles on 2027-01-01
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		supportsSystemMessage: 'separated',
		specialToolFormat: 'gemini-style',
		reasoningCapabilities: {
			supportsReasoning: true,
			canTurnOffReasoning: true,
			canIOReasoning: false,
			reasoningSlider: { type: 'budget_slider', min: 1024, max: 8192, default: 1024 },
			reasoningReservedOutputTokenSpace: 8192,
		},
	},
	'gemini-3.5-flash-lite': { // https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite
		contextWindow: 1_048_576,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 0.30, cache_read: 0.03, output: 2.50 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		supportsSystemMessage: 'separated',
		specialToolFormat: 'gemini-style',
		reasoningCapabilities: {
			supportsReasoning: true,
			canTurnOffReasoning: true,
			canIOReasoning: false,
			reasoningSlider: { type: 'budget_slider', min: 1024, max: 8192, default: 1024 },
			reasoningReservedOutputTokenSpace: 8192,
		},
	},
	'gemini-3.1-pro-preview': { // preview — https://ai.google.dev/gemini-api/docs/models
		contextWindow: 1_048_576,
		reservedOutputTokenSpace: 65_536,
		cost: { input: 2.00, cache_read: 0.20, output: 12.00 }, // prompts <= 200k tokens
		downloadable: false,
		supportsFIM: false,
		supportsVision: true,
		supportsPDF: true,
		supportsSystemMessage: 'separated',
		specialToolFormat: 'gemini-style',
		reasoningCapabilities: {
			supportsReasoning: true,
			canTurnOffReasoning: true,
			canIOReasoning: false,
			reasoningSlider: { type: 'budget_slider', min: 1024, max: 8192, default: 1024 },
			reasoningReservedOutputTokenSpace: 8192,
		},
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }

const geminiSettings: VoidStaticProviderInfo = {
	modelOptions: geminiModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof geminiModelOptions | null = null
		// the models Kodia no longer offers go to Google's replacement: 3.7 and 3.5 Flash, whose requests Google serves
		// with 3.8 and 3.6 Flash; 3.1 Flash-Lite, deprecated; Gemini 1 and 2
		if (lower.includes('3.8') || lower.includes('3.7')) fallbackName = 'gemini-3.8-flash'
		else if (lower.includes('3.6')) fallbackName = 'gemini-3.6-flash'
		else if (lower.includes('3.5') && lower.includes('lite')) fallbackName = 'gemini-3.5-flash-lite'
		else if (lower.includes('3.5') && lower.includes('flash')) fallbackName = 'gemini-3.6-flash'
		else if (lower.includes('3.1') || lower.includes('gemini-3')) {
			if (lower.includes('lite')) fallbackName = 'gemini-3.5-flash-lite'
			else if (lower.includes('pro')) fallbackName = 'gemini-3.1-pro-preview'
			else fallbackName = 'gemini-3.8-flash'
		}
		else if (lower.includes('2.5') || lower.includes('2-5') || lower.includes('2.0') || lower.includes('1.5') || lower.includes('preview') || lower.includes('-exp-')) {
			if (lower.includes('flash-lite') || lower.includes('flash_lite')) fallbackName = 'gemini-3.5-flash-lite'
			else if (lower.includes('pro')) fallbackName = 'gemini-3.1-pro-preview'
			else fallbackName = 'gemini-3.6-flash'
		}
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...geminiModelOptions[fallbackName] }
		return null
	},
}



// ---------------- DEEPSEEK API ----------------
const deepseekFlashOptions = { // DeepSeek-V4.1-Flash — https://api-docs.deepseek.com/quick_start/pricing
	contextWindow: 1_000_000,
	reservedOutputTokenSpace: 384_000,
	cost: { cache_read: 0.003, input: 0.15, output: 0.60 },
	downloadable: false,
	supportsFIM: true,
	supportsVision: true,
	specialToolFormat: 'openai-style',
	supportsSystemMessage: 'system-role',
	reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: true, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
} as const satisfies VoidStaticModelInfo

const deepseekModelOptions = {
	'deepseek-flash': deepseekFlashOptions,
	'deepseek-v4-pro': { // https://api-docs.deepseek.com/quick_start/pricing
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 384_000,
		cost: { cache_read: 0.022, input: 0.66, output: 1.98 }, // off-peak; peak hours (01:00-04:00 and 06:00-10:00 UTC on weekdays) cost double
		downloadable: false,
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: true, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }


const deepseekSettings: VoidStaticProviderInfo = {
	modelOptions: deepseekModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof deepseekModelOptions | null = null
		if (lower.includes('v4-pro') || lower.includes('v4_pro')) fallbackName = 'deepseek-v4-pro'
		// deepseek-v4-flash and deepseek-v4-flash-vision-exp are retired: DeepSeek serves their requests with deepseek-flash
		else if (lower.includes('flash') || lower.includes('v4.1') || lower.includes('r1') || lower.includes('v4') || lower.includes('deepseek')) fallbackName = 'deepseek-flash'
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...deepseekModelOptions[fallbackName] }
		return null
	},
	providerReasoningIOSettings: {
		// reasoning: OAICompat +  response.choices[0].delta.reasoning_content // https://api-docs.deepseek.com/guides/reasoning_model
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { nameOfFieldInDelta: 'reasoning_content' },
	},
}



// ---------------- MISTRAL ----------------

// mistral-small (Small 4) and mistral-medium (Medium 3.5) support adjustable reasoning via the native
// `reasoning_effort` param, which on these models only accepts 'none' (minimal, no thinking chunk) or 'high'
// (full thinking) — the other SDK enum values (minimal/low/medium/xhigh) 400 with "not enabled for this model".
const mistralReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canIOReasoning: true,
	canTurnOffReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['none', 'high'], default: 'none' },
	openSourceThinkTags: ['<think>', '</think>'] as [string, string],
}

// Large 4 takes the same 'none' / 'high' reasoning_effort, but Kodia defaults it to 'high': without the
// param it doesn't think at all, and Mistral recommends 'high' for code and agentic work.
// https://docs.mistral.ai/capabilities/reasoning
const mistralLarge4ReasoningEffortCapabilities = {
	...mistralReasoningEffortCapabilities,
	reasoningSlider: { type: 'effort_slider' as const, values: ['none', 'high'], default: 'high' },
}

// GLM 5.3: thinking cannot be disabled; official efforts are low / high / max (default max).
// https://z.ai/blog/glm-5.3 — Mistral hosts it unmodified: https://docs.mistral.ai/models/zai-glm-5-3
const glm53ReasoningEffortCapabilities = {
	supportsReasoning: true as const,
	canIOReasoning: true,
	canTurnOffReasoning: false,
	reasoningSlider: { type: 'effort_slider' as const, values: ['low', 'high', 'max'], default: 'max' },
	openSourceThinkTags: ['<think>', '</think>'] as [string, string],
}

// Mistral bills prompt-cache hits at 10% of the input price, so cache_read is input / 10 (except GLM, priced by Z.ai).
// https://docs.mistral.ai/studio-api/conversations/advanced/prompt-caching
const mistralModelOptions = { // https://docs.mistral.ai/getting-started/models/models_overview/
	'zai-glm-5-3': { // Z.ai GLM 5.3 — https://docs.mistral.ai/models/zai-glm-5-3
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 1.40, cache_read: 0.14, output: 4.40 },
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: glm53ReasoningEffortCapabilities,
	},
	'mistral-large-4': { // Mistral Large 4 "Le Chonk", public preview (API id also mistral-large-4-0) — https://docs.mistral.ai/models/mistral-large-4-0
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 262_144,
		cost: { input: 0.70, cache_read: 0.07, output: 2.10 }, // https://docs.mistral.ai/inference/pricing
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		supportsPDF: true, // PDFs go as document_url chunks (convertToLLMMessageService): https://docs.mistral.ai/capabilities/document_ai/document_qna
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' }, // open-weight, weights announced for end of October 2026
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: mistralLarge4ReasoningEffortCapabilities,
	},
	'mistral-large-latest': { // Mistral Large 3 — https://docs.mistral.ai/models/model-cards/mistral-large-3-25-12
		contextWindow: 256_000,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 0.50, cache_read: 0.05, output: 1.50 },
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		supportsPDF: true, // PDFs go as document_url chunks (convertToLLMMessageService): https://docs.mistral.ai/capabilities/document_ai/document_qna
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'mistral-medium-latest': { // Mistral Medium 3.5 — https://docs.mistral.ai/models/model-cards/mistral-medium-3-5-26-04
		contextWindow: 256_000,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 1.50, cache_read: 0.15, output: 7.50 },
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		supportsPDF: true, // PDFs go as document_url chunks (convertToLLMMessageService): https://docs.mistral.ai/capabilities/document_ai/document_qna
		supportsPredictedOutputs: true, // listed on the model card; https://docs.mistral.ai/studio-api/conversations/advanced/predicted-outputs
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: mistralReasoningEffortCapabilities,
	},
	'mistral-small-latest': { // Mistral Small 4 — https://docs.mistral.ai/models/model-cards/mistral-small-4-0-26-03
		contextWindow: 256_000,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 0.15, cache_read: 0.015, output: 0.60 },
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		supportsPDF: true, // PDFs go as document_url chunks (convertToLLMMessageService): https://docs.mistral.ai/capabilities/document_ai/document_qna
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: mistralReasoningEffortCapabilities,
	},
	'codestral-latest': { // Codestral 25.08 — https://docs.mistral.ai/models/model-cards/codestral-25-08
		contextWindow: 128_000,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 0.30, cache_read: 0.03, output: 0.90 },
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 13 },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'ministral-14b-latest': { // Ministral 3 14B — https://docs.mistral.ai/models/model-cards/ministral-3-14b-25-12
		contextWindow: 256_000,
		reservedOutputTokenSpace: 4_096,
		cost: { input: 0.20, cache_read: 0.02, output: 0.20 },
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'ministral-8b-latest': { // Ministral 3 8B — https://docs.mistral.ai/models/model-cards/ministral-3-8b-25-12
		contextWindow: 256_000,
		reservedOutputTokenSpace: 4_096,
		cost: { input: 0.15, cache_read: 0.015, output: 0.15 },
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 4.1 },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'ministral-3b-latest': { // Ministral 3 3B — https://docs.mistral.ai/models/model-cards/ministral-3-3b-25-12
		contextWindow: 256_000,
		reservedOutputTokenSpace: 4_096,
		cost: { input: 0.10, cache_read: 0.01, output: 0.10 },
		supportsFIM: true, // Activer le FIM
		supportsVision: true,
		specialToolFormat: 'openai-style',
		downloadable: { sizeGb: 'not-known' },
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }

const mistralSettings: VoidStaticProviderInfo = {
	modelOptions: mistralModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof mistralModelOptions | null = null
		if (lower.includes('glm')) fallbackName = 'zai-glm-5-3' // GLM 5.2 too: Mistral retires it on 2026-10-31
		else if (lower.includes('codestral')) fallbackName = 'codestral-latest'
		else if (lower.includes('ministral')) {
			if (lower.includes('14')) fallbackName = 'ministral-14b-latest'
			else if (lower.includes('8')) fallbackName = 'ministral-8b-latest'
			else fallbackName = 'ministral-3b-latest'
		}
		else if (lower.includes('large-4') || lower.includes('large-26')) fallbackName = 'mistral-large-4'
		else if (lower.includes('mistral-large') || lower.includes('large-25')) fallbackName = 'mistral-large-latest'
		else if (lower.includes('mistral-medium') || lower.includes('medium-3')) fallbackName = 'mistral-medium-latest'
		else if (lower.includes('mistral-small') || lower.includes('small-26') || lower.includes('small-4')) fallbackName = 'mistral-small-latest'
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...mistralModelOptions[fallbackName] }
		return null
	},
	providerReasoningIOSettings: {
		input: { includeInPayload: mistralIncludeInPayloadReasoning },
		output: { needsManualParse: true },
	},
}


// ---------------- GROQ ----------------
const groqModelOptions = { // https://console.groq.com/docs/models, https://groq.com/pricing/
	'openai/gpt-oss-120b': {
		contextWindow: 128_000,
		reservedOutputTokenSpace: 32_768,
		cost: { input: 0.15, output: 0.60 },
		downloadable: false,
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: openAIReasoningEffortCapabilities,
	},
	'openai/gpt-oss-20b': {
		contextWindow: 128_000,
		reservedOutputTokenSpace: 32_768,
		cost: { input: 0.075, output: 0.30 },
		downloadable: false,
		supportsFIM: false,
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: openAIReasoningEffortCapabilities,
	},
	'qwen/qwen3.8-27b': { // preview — https://console.groq.com/docs/models
		contextWindow: 131_042,
		reservedOutputTokenSpace: 16_384,
		cost: { input: 0.80, output: 4.00 },
		downloadable: false,
		supportsFIM: false,
		supportsVision: true, // the one Groq model with image input (up to 3 per request) — https://console.groq.com/docs/vision
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		reasoningCapabilities: { supportsReasoning: true, canTurnOffReasoning: true, canIOReasoning: true, openSourceThinkTags: ['<think>', '</think>'] },
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }
const groqSettings: VoidStaticProviderInfo = {
	modelOptions: groqModelOptions,
	modelOptionsFallback: (modelName) => {
		const lower = modelName.toLowerCase()
		let fallbackName: keyof typeof groqModelOptions | null = null
		// Groq retired Qwen 3.6 27B and Qwen3 32B, Llama 3.3 70B and Llama 3.1 8B: its replacements. Compound and
		// Compound Mini, retired with no replacement, stay unrecognized: Groq's error says they're gone
		if (lower.includes('gpt-oss') && (lower.includes('120') || lower.includes('120b'))) fallbackName = 'openai/gpt-oss-120b'
		else if (lower.includes('gpt-oss') && (lower.includes('20') || lower.includes('20b'))) fallbackName = 'openai/gpt-oss-20b'
		else if (lower.includes('qwen3') || lower.includes('qwen-3')) fallbackName = 'qwen/qwen3.8-27b'
		else if (lower.includes('llama-3.3') || lower.includes('llama3.3')) fallbackName = 'openai/gpt-oss-120b'
		else if (lower.includes('llama-3.1') || lower.includes('llama3.1')) fallbackName = 'openai/gpt-oss-20b'
		if (fallbackName) return { modelName: fallbackName, recognizedModelName: fallbackName, ...groqModelOptions[fallbackName] }
		return null
	},
	providerReasoningIOSettings: {
		// Must be set to either parsed or hidden when using tool calling https://console.groq.com/docs/reasoning
		input: {
			includeInPayload: (reasoningInfo) => {
				if (!reasoningInfo?.isReasoningEnabled) return null
				if (reasoningInfo.type === 'budget_slider_value') {
					return { reasoning_format: 'parsed' }
				}
				return null
			}
		},
		output: { nameOfFieldInDelta: 'reasoning' },
	},
}


// ---------------- GOOGLE VERTEX ----------------
const googleVertexModelOptions = {
} as const satisfies Record<string, VoidStaticModelInfo>
const googleVertexSettings: VoidStaticProviderInfo = {
	modelOptions: googleVertexModelOptions,
	modelOptionsFallback: (modelName) => { return null },
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
	},
}

// ---------------- MICROSOFT AZURE ----------------
const microsoftAzureModelOptions = {
} as const satisfies Record<string, VoidStaticModelInfo>
const microsoftAzureSettings: VoidStaticProviderInfo = {
	modelOptions: microsoftAzureModelOptions,
	modelOptionsFallback: (modelName) => { return null },
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
	},
}

// ---------------- AWS BEDROCK ----------------
const awsBedrockModelOptions = {
} as const satisfies Record<string, VoidStaticModelInfo>

const awsBedrockSettings: VoidStaticProviderInfo = {
	modelOptions: awsBedrockModelOptions,
	modelOptionsFallback: (modelName) => { return null },
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
	},
}


// ---------------- VLLM, OLLAMA, OPENAICOMPAT (self-hosted / local) ----------------
const ollamaModelOptions = {
	'qwen2.5-coder:7b': {
		contextWindow: 32_000,
		reservedOutputTokenSpace: null,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 1.9 },
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'qwen2.5-coder:3b': {
		contextWindow: 32_000,
		reservedOutputTokenSpace: null,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 1.9 },
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'qwen2.5-coder:1.5b': {
		contextWindow: 32_000,
		reservedOutputTokenSpace: null,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: .986 },
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'llama3.1': {
		contextWindow: 128_000,
		reservedOutputTokenSpace: null,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 4.9 },
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'qwen2.5-coder': {
		contextWindow: 128_000,
		reservedOutputTokenSpace: null,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 4.7 },
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'qwq': {
		contextWindow: 128_000,
		reservedOutputTokenSpace: 32_000,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 20 },
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canIOReasoning: false, canTurnOffReasoning: false, openSourceThinkTags: ['<think>', '</think>'] },
	},
	'deepseek-r1': {
		contextWindow: 128_000,
		reservedOutputTokenSpace: null,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 4.7 },
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: { supportsReasoning: true, canIOReasoning: false, canTurnOffReasoning: false, openSourceThinkTags: ['<think>', '</think>'] },
	},
	'devstral:latest': {
		contextWindow: 131_000,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 0, output: 0 },
		downloadable: { sizeGb: 14 },
		supportsFIM: false,
		specialToolFormat: 'openai-style', // Devstral is designed for agentic tool use
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},

} as const satisfies Record<string, VoidStaticModelInfo>


const vLLMSettings: VoidStaticProviderInfo = {
	modelOptionsFallback: (modelName) => extensiveModelOptionsFallback(modelName, { downloadable: { sizeGb: 'not-known' } }),
	modelOptions: {},
	providerReasoningIOSettings: {
		// reasoning: OAICompat + response.choices[0].delta.reasoning_content // https://docs.vllm.ai/en/stable/features/reasoning_outputs.html#streaming-chat-completions
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { nameOfFieldInDelta: 'reasoning_content' },
	},
}

const lmStudioSettings: VoidStaticProviderInfo = {
	modelOptionsFallback: (modelName) => extensiveModelOptionsFallback(modelName, { downloadable: { sizeGb: 'not-known' }, contextWindow: 4_096 }),
	modelOptions: {},
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { needsManualParse: true },
	},
}

const mlxSettings: VoidStaticProviderInfo = {
	modelOptionsFallback: (modelName) => extensiveModelOptionsFallback(modelName, { downloadable: { sizeGb: 'not-known' } }),
	modelOptions: {},
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { needsManualParse: true },
	},
}

const ollamaSettings: VoidStaticProviderInfo = {
	modelOptionsFallback: (modelName) => {
		const res = extensiveModelOptionsFallback(modelName, { downloadable: { sizeGb: 'not-known' } })
		// Ollama exposes native tool calling on its OpenAI-compatible /v1 endpoint, so autodetected chat/instruct
		// models should use real tool calls in agent mode instead of the brittle XML fallback. We gate on
		// supportsSystemMessage so pure completion models (e.g. starcoder2, codegemma) are left untouched.
		if (res && res.supportsSystemMessage && !res.specialToolFormat) {
			res.specialToolFormat = 'openai-style'
		}
		return res
	},
	modelOptions: ollamaModelOptions,
	providerReasoningIOSettings: {
		// reasoning: we need to filter out reasoning <think> tags manually
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { needsManualParse: true },
	},
}

const openaiCompatible: VoidStaticProviderInfo = {
	modelOptionsFallback: (modelName) => extensiveModelOptionsFallback(modelName),
	modelOptions: {},
	providerReasoningIOSettings: {
		// reasoning: we have no idea what endpoint they used, so we can't consistently parse out reasoning
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { nameOfFieldInDelta: 'reasoning_content' },
	},
}

const liteLLMSettings: VoidStaticProviderInfo = { // https://docs.litellm.ai/docs/reasoning_content
	modelOptionsFallback: (modelName) => extensiveModelOptionsFallback(modelName, { downloadable: { sizeGb: 'not-known' } }),
	modelOptions: {},
	providerReasoningIOSettings: {
		input: { includeInPayload: openAICompatIncludeInPayloadReasoning },
		output: { nameOfFieldInDelta: 'reasoning_content' },
	},
}


// ---------------- OPENROUTER ----------------
const openRouterModelOptions_assumingOpenAICompat = {
	'anthropic/claude-fable-5.1': {
		...anthropicModelOptions['claude-fable-5-1'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-fable-5': {
		...anthropicModelOptions['claude-fable-5'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-opus-5.5': {
		...anthropicModelOptions['claude-opus-5-5'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-opus-5': {
		...anthropicModelOptions['claude-opus-5'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-opus-4.8': {
		...anthropicModelOptions['claude-opus-4-8'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-opus-4.7': {
		...anthropicModelOptions['claude-opus-4-7'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-sonnet-5.5': {
		...anthropicModelOptions['claude-sonnet-5-5'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-sonnet-5': {
		...anthropicModelOptions['claude-sonnet-5'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'anthropic/claude-sonnet-4.6': {
		...anthropicModelOptions['claude-sonnet-4-6'],
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'google/gemini-3.8-flash': {
		...geminiModelOptions['gemini-3.8-flash'],
		cost: { input: 0.825, cache_read: 0.0825, output: 4.125 }, // OpenRouter's price, 10% over Google's
		supportsSystemMessage: 'system-role',
		specialToolFormat: 'openai-style',
		downloadable: false,
	},
	'openai/gpt-6-astra': {
		...openAIModelOptions['gpt-6-astra'],
		downloadable: false,
	},
	'openai/gpt-6.1-sol': {
		...openAIModelOptions['gpt-6.1-sol'],
		downloadable: false,
	},
	'openai/gpt-6-sol': {
		...openAIModelOptions['gpt-6-sol'],
		downloadable: false,
	},
	'openai/gpt-6-luna': {
		...openAIModelOptions['gpt-6-luna'],
		downloadable: false,
	},
	'openai/gpt-5.6': {
		...openAIModelOptions['gpt-5.6'],
		downloadable: false,
	},
	'openai/gpt-5.5': {
		...openAIModelOptions['gpt-5.5'],
		downloadable: false,
	},
	'x-ai/grok-4.7': {
		...xAIModelOptions['grok-4.7'],
		supportsPDF: true, // OpenRouter reads files natively for this model (input_modalities: file)
		downloadable: false,
	},
	'x-ai/grok-4.6': {
		...xAIModelOptions['grok-4.6'],
		supportsPDF: true, // OpenRouter reads files natively for this model (input_modalities: file)
		downloadable: false,
	},
	'mistralai/mistral-large-4-0': {
		...mistralModelOptions['mistral-large-4'],
		supportsPDF: false, // no native file input on OpenRouter (PDFs would go through its paid OCR)
		contextWindow: 1_048_576, // https://openrouter.ai/mistralai/mistral-large-4-0
		downloadable: false,
	},
	'mistralai/mistral-large-2512': {
		...mistralModelOptions['mistral-large-latest'],
		supportsPDF: true, // OpenRouter reads files natively for this model (input_modalities: file)
		downloadable: false,
	},
	// Mistral retired Devstral 2 from its API on 2026-07-31 (Medium 3.5 replaces it), but OpenRouter still serves it.
	'mistralai/devstral-2512': { // https://openrouter.ai/mistralai/devstral-2512
		supportsPDF: true, // OpenRouter reads files natively for this model (input_modalities: file)
		contextWindow: 262_144,
		reservedOutputTokenSpace: 8_192,
		cost: { input: 0.40, cache_read: 0.04, output: 2.00 },
		supportsFIM: true,
		specialToolFormat: 'openai-style',
		downloadable: false,
		supportsSystemMessage: 'system-role',
		reasoningCapabilities: false,
	},
	'z-ai/glm-5.3': {
		...mistralModelOptions['zai-glm-5-3'],
		contextWindow: 1_048_576, // https://openrouter.ai/z-ai/glm-5.3
		cost: { input: 0.0699, cache_read: 0.0689, output: 1.40 }, // OpenRouter's price; it moves with the serving providers
		downloadable: false,
	},
	// Mistral retires GLM 5.2 from its API on 2026-10-31 (GLM 5.3 replaces it), but OpenRouter still serves it.
	'z-ai/glm-5.2': { // https://openrouter.ai/z-ai/glm-5.2
		contextWindow: 1_000_000,
		reservedOutputTokenSpace: 128_000,
		cost: { input: 1.40, cache_read: 0.14, output: 4.40 },
		supportsFIM: false,
		specialToolFormat: 'openai-style',
		downloadable: false,
		supportsSystemMessage: 'system-role',
		// GLM thinks by default; no effort slider. Thinking chunks / <think> tags are still parsed.
		reasoningCapabilities: { supportsReasoning: true, canIOReasoning: true, canTurnOffReasoning: false, openSourceThinkTags: ['<think>', '</think>'] },
	},
	'deepseek/deepseek-v4.1-flash': {
		...deepseekModelOptions['deepseek-flash'],
		contextWindow: 1_048_576, // https://openrouter.ai/deepseek/deepseek-v4.1-flash
		cost: { input: 0.0503, cache_read: 0.018, output: 0.48 }, // OpenRouter's price; it moves with the serving providers
		downloadable: false,
	},
	'deepseek/deepseek-v4-pro': {
		...deepseekModelOptions['deepseek-v4-pro'],
		downloadable: false,
	},
	'qwen/qwen3.8-27b': { // https://openrouter.ai/qwen/qwen3.8-27b
		...groqModelOptions['qwen/qwen3.8-27b'],
		contextWindow: 1_024_000, // the largest serving provider's; most serve 262,144, and OpenRouter routes long prompts to the others
		cost: { input: 0.15, cache_read: 0.0375, output: 1.875 }, // OpenRouter's price; it moves with the serving providers
		downloadable: false,
	},
} as const satisfies { [s: string]: VoidStaticModelInfo }

const openRouterSettings: VoidStaticProviderInfo = {
	modelOptions: openRouterModelOptions_assumingOpenAICompat,
	modelOptionsFallback: (modelName) => {
		const res = extensiveModelOptionsFallback(modelName)
		// openRouter does not support gemini-style, use openai-style instead
		if (res?.specialToolFormat === 'gemini-style') {
			res.specialToolFormat = 'openai-style'
		}
		return res
	},
	providerReasoningIOSettings: {
		// reasoning: OAICompat + response.choices[0].delta.reasoning : payload should have {include_reasoning: true} https://openrouter.ai/announcements/reasoning-tokens-for-thinking-models
		input: {
			// https://openrouter.ai/docs/use-cases/reasoning-tokens
			includeInPayload: (reasoningInfo) => {
				if (!reasoningInfo?.isReasoningEnabled) return null

				if (reasoningInfo.type === 'adaptive') {
					return {
						reasoning: {
							enabled: true
						}
					}
				}
				if (reasoningInfo.type === 'budget_slider_value') {
					return {
						reasoning: {
							max_tokens: reasoningInfo.reasoningBudget
						}
					}
				}
				if (reasoningInfo.type === 'effort_slider_value')
					return {
						reasoning: {
							effort: reasoningInfo.reasoningEffort
						}
					}
				return null
			}
		},
		output: { nameOfFieldInDelta: 'reasoning' },
	},
}




// ---------------- model settings of everything above ----------------

const modelSettingsOfProvider: { [providerName in BuiltinProviderName]: VoidStaticProviderInfo } = {
	openAI: openAISettings,
	anthropic: anthropicSettings,
	xAI: xAISettings,
	gemini: geminiSettings,

	// open source models
	deepseek: deepseekSettings,
	groq: groqSettings,

	// open source models + providers (mixture of everything)
	openRouter: openRouterSettings,
	vLLM: vLLMSettings,
	ollama: ollamaSettings,
	openAICompatible: openaiCompatible,
	mistral: mistralSettings,

	liteLLM: liteLLMSettings,
	lmStudio: lmStudioSettings,
	mlx: mlxSettings,

	googleVertex: googleVertexSettings,
	microsoftAzure: microsoftAzureSettings,
	awsBedrock: awsBedrockSettings,
} as const


// ---------------- exports ----------------

// Kodia: the models detected through a provider's API (OpenRouter's free models, the models missing from the catalog),
// with the capabilities the API gave. They're saved with the provider's models in the settings, which every request
// carries to the main process: the settings service sets them here in the renderer, and sendLLMMessage in the main process.
let detectedModelOptions: { [providerName in ProviderName]?: { [modelName: string]: Partial<VoidStaticModelInfo> } } = {};
let modelsDevFacts: { [providerName in ProviderName]?: ModelsDevFactsOfModel } = {};
export const setDetectedModelOptions = (settingsOfProvider: SettingsOfProvider) => {
	const options: typeof detectedModelOptions = {};
	for (const providerName of Object.keys(settingsOfProvider) as ProviderName[]) {
		for (const { modelName, detectedCapabilities } of settingsOfProvider[providerName]?.models ?? []) {
			if (detectedCapabilities) (options[providerName] ??= {})[modelName] = detectedCapabilities;
		}
	}
	detectedModelOptions = options;
	modelsDevFacts = Object.fromEntries((Object.keys(settingsOfProvider) as ProviderName[]).map(p => [p, settingsOfProvider[p]?.modelsDev]));
}

// returns the capabilities and the adjusted modelName if it was a fallback. What models.dev says of the model goes over
// Kodia's catalog, what its provider's API says over that, and the user's overrides over all.
export const getModelCapabilities = (
	providerName: ProviderName,
	modelName: string,
	overridesOfModel: OverridesOfModel | undefined
): ReturnType<typeof builtinModelCapabilities> => {
	const builtin = builtinModelCapabilities(providerName, modelName)
	const overrides = overridesAsCapabilities(overridesOfModel?.[providerName]?.[modelName]);
	const facts = modelsDevFacts[providerName]?.[modelName]
	// a retired model sent as its replacement isn't the one models.dev describes
	if (!facts || builtin.modelName !== modelName) return { ...builtin, ...overrides }

	const fromFacts = capabilitiesOfModelsDevFacts(builtinProviderNameOf(providerName), facts, builtin, builtin.isUnrecognizedModel)
	const isCatalogModel = Object.keys(modelSettingsOfProvider[builtinProviderNameOf(providerName)].modelOptions).some(m => m.toLowerCase() === modelName.toLowerCase())
	const detected = isCatalogModel ? undefined : detectedModelOptions[providerName]?.[modelName]
	return { ...builtin, ...fromFacts, ...detected, ...overrides, modelName, recognizedModelName: builtin.recognizedModelName ?? modelName, isUnrecognizedModel: false }
}

const builtinModelCapabilities = (
	providerName: ProviderName,
	modelName: string,
): VoidStaticModelInfo & (
	| { modelName: string; recognizedModelName: string; isUnrecognizedModel: false }
	| { modelName: string; recognizedModelName?: undefined; isUnrecognizedModel: true }
) => {

	const lowercaseModelName = modelName.toLowerCase()

	// an OpenAI-compatible provider the user added is one more 'openAICompatible', with its own overrides and detected models
	const { modelOptions, modelOptionsFallback } = modelSettingsOfProvider[builtinProviderNameOf(providerName)]

	// search model options object directly first
	for (const modelName_ in modelOptions) {
		const lowercaseModelName_ = modelName_.toLowerCase()
		if (lowercaseModelName === lowercaseModelName_) {
			// spread the catalog entry under its own key: the user's spelling may differ in case
			return { ...modelOptions[modelName_], modelName, recognizedModelName: modelName_, isUnrecognizedModel: false };
		}
	}

	// a model detected through the provider's API: what the API says, over what its name tells
	const detected = detectedModelOptions[providerName]?.[modelName];
	if (detected) {
		const known = modelOptionsFallback(modelName);
		// a local server only says a model's context window: a name Kodia doesn't know is still a model it doesn't know
		if (!known && Object.keys(detected).every(key => key === 'contextWindow')) {
			return { ...defaultModelOptions, supportsVision: looksLikeVisionModel(lowercaseModelName), ...detected, modelName, isUnrecognizedModel: true };
		}
		const fromName = known ?? { ...defaultModelOptions, supportsVision: looksLikeVisionModel(lowercaseModelName) };
		return { ...fromName, ...detected, modelName, recognizedModelName: modelName, isUnrecognizedModel: false };
	}

	const result = modelOptionsFallback(modelName)
	if (result) {
		return { ...result, modelName: result.modelName, isUnrecognizedModel: false };
	}

	// an unknown family can still be a known kind of vision model (llava, moondream, minicpm-v...)
	return { modelName, ...defaultModelOptions, supportsVision: looksLikeVisionModel(modelName.toLowerCase()), isUnrecognizedModel: true };
}

// Dollars for one request. `cost` is per million tokens; cache rates fall back to the input rate
// when the catalog doesn't list them.
export const getUsageCost = (usage: LLMUsage, cost: VoidStaticModelInfo['cost']): number => {
	return (
		usage.input * cost.input
		+ usage.output * cost.output
		+ (usage.cacheRead ?? 0) * (cost.cache_read ?? cost.input)
		+ (usage.cacheWrite ?? 0) * (cost.cache_write ?? cost.input)
	) / 1_000_000
}

// non-model settings
export const getProviderCapabilities = (providerName: ProviderName) => {
	const { providerReasoningIOSettings } = modelSettingsOfProvider[builtinProviderNameOf(providerName)]
	return { providerReasoningIOSettings }
}


export type SendableReasoningInfo = {
	type: 'budget_slider_value',
	isReasoningEnabled: true,
	reasoningBudget: number,
} | {
	type: 'effort_slider_value',
	isReasoningEnabled: true,
	reasoningEffort: string,
} | {
	type: 'adaptive',
	isReasoningEnabled: true,
} | null



export const getIsReasoningEnabledState = (
	featureName: FeatureName,
	providerName: ProviderName,
	modelName: string,
	modelSelectionOptions: ModelSelectionOptions | undefined,
	overridesOfModel: OverridesOfModel | undefined,
) => {
	const { supportsReasoning, canTurnOffReasoning } = getModelCapabilities(providerName, modelName, overridesOfModel).reasoningCapabilities || {}
	if (!supportsReasoning) return false

	// default to enabled if can't turn off, or if the featureName is Chat.
	const defaultEnabledVal = featureName === 'Chat' || !canTurnOffReasoning

	const isReasoningEnabled = modelSelectionOptions?.reasoningEnabled ?? defaultEnabledVal
	return isReasoningEnabled
}


export const getReservedOutputTokenSpace = (providerName: ProviderName, modelName: string, opts: { isReasoningEnabled: boolean, overridesOfModel: OverridesOfModel | undefined }) => {
	const {
		reasoningCapabilities,
		reservedOutputTokenSpace,
	} = getModelCapabilities(providerName, modelName, opts.overridesOfModel)
	// the reasoning override only applies when set; otherwise the model's own output limit
	return (opts.isReasoningEnabled && reasoningCapabilities ? reasoningCapabilities.reasoningReservedOutputTokenSpace : undefined) ?? reservedOutputTokenSpace
}

// used to force reasoning state (complex) into something simple we can just read from when sending a message
export const getSendableReasoningInfo = (
	featureName: FeatureName,
	providerName: ProviderName,
	modelName: string,
	modelSelectionOptions: ModelSelectionOptions | undefined,
	overridesOfModel: OverridesOfModel | undefined,
): SendableReasoningInfo => {

	const { reasoningSlider: reasoningBudgetSlider } = getModelCapabilities(providerName, modelName, overridesOfModel).reasoningCapabilities || {}
	const isReasoningEnabled = getIsReasoningEnabledState(featureName, providerName, modelName, modelSelectionOptions, overridesOfModel)
	if (!isReasoningEnabled) return null

	// check for reasoning budget
	const reasoningBudget = reasoningBudgetSlider?.type === 'budget_slider' ? modelSelectionOptions?.reasoningBudget ?? reasoningBudgetSlider?.default : undefined
	if (reasoningBudget) {
		return { type: 'budget_slider_value', isReasoningEnabled: isReasoningEnabled, reasoningBudget: reasoningBudget }
	}

	// check for reasoning effort
	const reasoningEffort = reasoningBudgetSlider?.type === 'effort_slider' ? modelSelectionOptions?.reasoningEffort ?? reasoningBudgetSlider?.default : undefined
	if (reasoningEffort) {
		return { type: 'effort_slider_value', isReasoningEnabled: isReasoningEnabled, reasoningEffort: reasoningEffort }
	}

	// adaptive thinking — the model decides how much to think, no budget/effort value to send
	if (reasoningBudgetSlider?.type === 'adaptive') {
		return { type: 'adaptive', isReasoningEnabled: isReasoningEnabled }
	}

	return null
}
