/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import type { VoidStaticModelInfo } from './modelCapabilities.js';
import type { BuiltinProviderName } from './voidSettingsTypes.js';

// Kodia: what models.dev (MIT) says of the cloud providers' models: context windows, prices and what they read. It's
// saved with each provider in the settings, so it works offline and reaches the main process with every request. Kodia's
// built-in catalog stays for how to talk to each model, and for before the list was ever read.

export const MODELS_DEV_URL = 'https://models.dev/api.json';

export const modelsDevIdOfProvider = {
	anthropic: 'anthropic',
	openAI: 'openai',
	gemini: 'google',
	xAI: 'xai',
	deepseek: 'deepseek',
	mistral: 'mistral',
	groq: 'groq',
	openRouter: 'openrouter',
	googleVertex: 'google-vertex',
	awsBedrock: 'amazon-bedrock',
	microsoftAzure: 'azure',
} as const satisfies { [providerName in BuiltinProviderName]?: string };
export type ModelsDevProviderName = keyof typeof modelsDevIdOfProvider;
export const modelsDevProviderNames = Object.keys(modelsDevIdOfProvider) as ModelsDevProviderName[];

export type ModelsDevFacts = {
	contextWindow?: number;
	maxOutput?: number;
	cost?: VoidStaticModelInfo['cost'];
	vision?: boolean;
	pdf?: boolean;
	tools?: boolean;
	efforts?: string[];
};
export type ModelsDevFactsOfModel = { [modelName: string]: ModelsDevFacts };

type ModelsDevModel = {
	limit?: { context?: number; output?: number };
	cost?: { input?: number; output?: number; cache_read?: number; cache_write?: number };
	modalities?: { input?: string[] };
	tool_call?: boolean;
	reasoning_options?: { type?: string; values?: unknown[] }[];
};
export type ModelsDevResponse = { [providerId: string]: { models?: { [modelId: string]: ModelsDevModel } } };

const positive = (n: unknown) => typeof n === 'number' && n > 0 ? n : undefined;
const price = (n: unknown) => typeof n === 'number' && n >= 0 ? n : undefined;
const definedOnly = <T extends object>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

const factsOf = (model: ModelsDevModel): ModelsDevFacts => {
	const input = price(model.cost?.input);
	const output = price(model.cost?.output);
	const efforts = model.reasoning_options?.find(o => o.type === 'effort')?.values?.filter((v): v is string => typeof v === 'string');
	return definedOnly<ModelsDevFacts>({
		contextWindow: positive(model.limit?.context),
		maxOutput: positive(model.limit?.output),
		cost: input === undefined || output === undefined ? undefined
			: definedOnly({ input, output, cache_read: price(model.cost?.cache_read), cache_write: price(model.cost?.cache_write) }),
		vision: model.modalities?.input?.includes('image'),
		pdf: model.modalities?.input?.includes('pdf'),
		tools: model.tool_call,
		efforts: efforts?.length ? efforts : undefined,
	});
};

// a dated snapshot goes by its model's facts when models.dev doesn't list it
const withoutDate = (modelName: string) => modelName.replace(/-(\d{4}-\d{2}-\d{2}|\d{8})$/, '');

// the facts of a provider's models, by the names the settings have them under
export const modelsDevFactsOfModels = (response: ModelsDevResponse, providerName: ModelsDevProviderName, modelNames: readonly string[]): ModelsDevFactsOfModel => {
	const models = response[modelsDevIdOfProvider[providerName]]?.models ?? {};
	const byName = new Map(Object.entries(models).map(([id, model]) => [id.toLowerCase(), model]));
	const facts: ModelsDevFactsOfModel = {};
	for (const modelName of modelNames) {
		const lower = modelName.toLowerCase();
		const model = byName.get(lower) ?? byName.get(withoutDate(lower));
		if (model) facts[modelName] = factsOf(model);
	}
	return facts;
};

// PDFs are sent in a shape only these providers' requests are known to take
const sendsPdf: readonly string[] = ['anthropic', 'openAI', 'gemini', 'openRouter'];

// what a fact changes of a model's capabilities, `known` when Kodia's catalog already says how to talk to it
export const capabilitiesOfModelsDevFacts = (providerName: string, facts: ModelsDevFacts, known: VoidStaticModelInfo, isUnrecognized: boolean): Partial<VoidStaticModelInfo> => {
	const contextWindow = facts.contextWindow ?? known.contextWindow;
	const capabilities: Partial<VoidStaticModelInfo> = definedOnly({
		contextWindow: facts.contextWindow,
		// some models may answer with as much as their whole window: reserving that would leave no room for the request
		reservedOutputTokenSpace: facts.maxOutput !== undefined && facts.maxOutput <= contextWindow / 2 ? facts.maxOutput : undefined,
		cost: facts.cost,
		supportsVision: facts.vision,
		supportsPDF: sendsPdf.includes(providerName) ? facts.pdf : undefined,
	});
	if (!isUnrecognized) return capabilities;

	// a model Kodia has never heard of: its provider's way of calling tools, giving instructions and setting effort
	const separated = providerName === 'anthropic' || providerName === 'gemini';
	capabilities.supportsSystemMessage = separated ? 'separated' : providerName === 'openAI' ? 'developer-role' : 'system-role';
	if (facts.tools) {
		capabilities.specialToolFormat = providerName === 'anthropic' ? 'anthropic-style' : providerName === 'gemini' ? 'gemini-style' : 'openai-style';
	}
	if (facts.efforts) {
		capabilities.reasoningCapabilities = {
			supportsReasoning: true,
			canTurnOffReasoning: false,
			canIOReasoning: providerName === 'anthropic',
			reasoningSlider: { type: 'effort_slider', values: facts.efforts, default: facts.efforts.includes('medium') ? 'medium' : facts.efforts[0] },
		};
	}
	return capabilities;
};
