/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

// Kodia: OpenAI-compatible providers the user adds in one click, with their base URL. Kodia lists the models of their
// API once the provider is set up, and starts 9router and gets its API key (see nineRouterTypes.ts). The provider keeps
// the id of its preset, so that this doesn't depend on the name the user gives it.

import type { DetectedModel } from './providerModels.js';
import type { VoidStaticModelInfo } from './modelCapabilities.js';
import { contextWindowOfListedModel } from './localSingleModelProviders.js';

export type OpenAICompatiblePresetId = '9router' | 'mammouth';

export type OpenAICompatiblePreset = {
	readonly id: OpenAICompatiblePresetId;
	readonly title: string;
	readonly endpoint: string;
	/** markdown under the provider's settings */
	readonly subTextMd: string;
	/**
	 * Which models of the API's list start switched on: all of them (9router lists the providers and combos the user
	 * set up in it), or those Kodia offers by default for the providers it knows (Mammouth lists more than a hundred).
	 */
	readonly shownModels: 'all' | 'kodiaDefaults';
};

export const NINE_ROUTER_PORT = 20128;
export const NINE_ROUTER_ENDPOINT = `http://127.0.0.1:${NINE_ROUTER_PORT}/v1`;

export const openAICompatiblePresets: readonly OpenAICompatiblePreset[] = [
	{
		id: '9router',
		title: '9router',
		endpoint: NINE_ROUTER_ENDPOINT,
		subTextMd: `[9router](https://github.com/decolua/9router) routes to the providers and subscriptions you connect on its [dashboard](http://127.0.0.1:${NINE_ROUTER_PORT}/dashboard). It's an npm package to install first, in a terminal: \`npm install -g 9router\` (it needs [Node.js](https://nodejs.org)). Kodia then starts it on your computer, gets its API key and lists its models.`,
		shownModels: 'all',
	},
	{
		id: 'mammouth',
		title: 'Mammouth AI',
		endpoint: 'https://api.mammouth.ai/v1',
		subTextMd: 'Get your [API key here](https://mammouth.ai/app/account/settings/api): the API uses credits. Kodia then lists its models.',
		shownModels: 'kodiaDefaults',
	},
];

export const presetOfId = (id: string | undefined): OpenAICompatiblePreset | undefined =>
	openAICompatiblePresets.find(preset => preset.id === id);

// what isn't a chat model, by name: these lists mix in embeddings, images, voice...
const notChatModel = /embed|rerank|moderation|image|imagen|banana|dall-e|sora|veo|tts|whisper|transcri|speech|audio|realtime/i;

type ListedModel = { id?: unknown; model_info?: { max_input_tokens?: unknown } };

const positive = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;

/**
 * The chat models of a preset provider's list (`/v1/models`), with the context window the list gives, and the names of
 * those that start switched on. `kodiaDefaultModelNames` are the models Kodia offers by default for the providers it knows.
 */
export const detectedModelsOfPreset = (preset: OpenAICompatiblePreset, listedModels: readonly unknown[], kodiaDefaultModelNames: readonly string[]): { detected: DetectedModel[]; shownModelNames: string[] } => {
	const detected: DetectedModel[] = [];
	for (const model of listedModels) {
		const { id, model_info } = (model ?? {}) as ListedModel;
		if (typeof id !== 'string' || !id || notChatModel.test(id) || detected.some(m => m.modelName === id)) {
			continue;
		}
		const contextWindow = contextWindowOfListedModel(model) ?? positive(model_info?.max_input_tokens);
		const capabilities: Partial<VoidStaticModelInfo> | undefined = contextWindow ? { contextWindow } : undefined;
		detected.push({ modelName: id, ...capabilities ? { capabilities } : {} });
	}
	const modelNames = detected.map(m => m.modelName);
	const shownModelNames = preset.shownModels === 'all' ? modelNames : modelNames.filter(modelName => kodiaDefaultModelNames.includes(modelName));
	return { detected, shownModelNames };
};
