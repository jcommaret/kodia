/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { defaultProviderSettings } from '../../common/modelCapabilities.js';
import { detectedModelsOfPreset, NINE_ROUTER_ENDPOINT, openAICompatiblePresets, presetOfId } from '../../common/openAICompatiblePresets.js';
import { displayNameOfNewOpenAICompatibleProvider, settingsOfProviderOfStoredState, settingsWithAddedOpenAICompatibleProvider } from '../../common/openAICompatibleProviders.js';
import { defaultSettingsOfProvider, displayInfoOfProviderName, providerNamesOf, SettingsOfProvider } from '../../common/voidSettingsTypes.js';

const nineRouter = presetOfId('9router')!;
const mammouth = presetOfId('mammouth')!;

// a provider is set up when every setting of its kind is filled in (see _validatedModelState)
const isSetUp = (settings: Record<string, unknown>) => Object.keys(defaultProviderSettings.openAICompatible).every(settingName => !!settings[settingName]);

const withAdded = (settingsOfProvider: SettingsOfProvider, providerName: `openAICompatible-${string}`, preset?: typeof nineRouter) =>
	settingsWithAddedOpenAICompatibleProvider(settingsOfProvider, providerName, displayNameOfNewOpenAICompatibleProvider(settingsOfProvider, preset), preset);

suite('Kodia - OpenAI-compatible providers from a preset', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('9router and Mammouth AI, with their base URLs', () => {
		assert.deepStrictEqual(openAICompatiblePresets.map(p => [p.id, p.title, p.endpoint]), [
			['9router', '9router', 'http://127.0.0.1:20128/v1'],
			['mammouth', 'Mammouth AI', 'https://api.mammouth.ai/v1'],
		]);
		assert.strictEqual(presetOfId('unknown'), undefined);
		assert.strictEqual(presetOfId(undefined), undefined);
	});

	test('a provider added from a preset has its name, base URL and preset, and is set up once it has a key', () => {
		const settingsOfProvider = withAdded(defaultSettingsOfProvider, 'openAICompatible-mam1', mammouth);
		const added = settingsOfProvider['openAICompatible-mam1'];
		assert.deepStrictEqual({ displayName: added.displayName, endpoint: added.endpoint, preset: added.preset, apiKey: added.apiKey, headersJSON: added.headersJSON },
			{ displayName: 'Mammouth AI', endpoint: 'https://api.mammouth.ai/v1', preset: 'mammouth', apiKey: '', headersJSON: '{}' });
		assert.strictEqual(displayInfoOfProviderName('openAICompatible-mam1', settingsOfProvider).title, 'Mammouth AI');
		assert.strictEqual(isSetUp(added), false);
		assert.strictEqual(isSetUp({ ...added, apiKey: 'sk-mammouth' }), true);
	});

	test('a second provider of the same preset gets a number, and the others keep theirs', () => {
		let settingsOfProvider = withAdded(defaultSettingsOfProvider, 'openAICompatible-9r1', nineRouter);
		settingsOfProvider = withAdded(settingsOfProvider, 'openAICompatible-9r2', nineRouter);
		settingsOfProvider = withAdded(settingsOfProvider, 'openAICompatible-oc1');
		assert.deepStrictEqual(providerNamesOf(settingsOfProvider).filter(p => p.startsWith('openAICompatible-')).map(p => displayInfoOfProviderName(p, settingsOfProvider).title),
			['9router', '9router 2', 'OpenAI-Compatible 2']);
		assert.strictEqual(settingsOfProvider['openAICompatible-oc1'].preset, undefined);
		assert.strictEqual(settingsOfProvider['openAICompatible-oc1'].endpoint, '');
	});

	test('the preset of a provider is kept across a restart', () => {
		const settingsOfProvider = withAdded(defaultSettingsOfProvider, 'openAICompatible-9r1', nineRouter);
		const restored = settingsOfProviderOfStoredState(JSON.parse(JSON.stringify(settingsOfProvider)));
		assert.strictEqual(restored['openAICompatible-9r1'].preset, '9router');
		assert.strictEqual(restored['openAICompatible-9r1'].endpoint, NINE_ROUTER_ENDPOINT);
	});

	suite('the models of a preset\'s API', () => {
		// what Mammouth's /v1/models gives (LiteLLM's format)
		const mammouthModels = [
			{ id: 'claude-sonnet-5-5', object: 'model', model_info: { max_input_tokens: 1000000, max_output_tokens: 64000 } },
			{ id: 'gpt-5.5', object: 'model', model_info: { max_input_tokens: 400000 } },
			{ id: 'gemini-3.8-flash', object: 'model' },
			{ id: 'text-embedding-3-large', object: 'model' },
			{ id: 'gpt-image-2', object: 'model' },
			{ id: 'gemini-nano-banana-2.1', object: 'model' },
			{ id: 'claude-sonnet-5-5', object: 'model' },
			{ object: 'model' },
		];
		const kodiaDefaults = ['claude-sonnet-5-5', 'gpt-6.1-sol', 'gemini-3.8-flash'];

		test('the chat models are listed once, with the context window the list gives', () => {
			const { detected } = detectedModelsOfPreset(mammouth, mammouthModels, kodiaDefaults);
			assert.deepStrictEqual(detected, [
				{ modelName: 'claude-sonnet-5-5', capabilities: { contextWindow: 1000000 } },
				{ modelName: 'gpt-5.5', capabilities: { contextWindow: 400000 } },
				{ modelName: 'gemini-3.8-flash' },
			]);
		});

		test('Mammouth: those Kodia offers by default for the providers it knows start switched on', () => {
			assert.deepStrictEqual(detectedModelsOfPreset(mammouth, mammouthModels, kodiaDefaults).shownModelNames, ['claude-sonnet-5-5', 'gemini-3.8-flash']);
		});

		test('9router: every model it lists starts switched on (the user set them up in 9router)', () => {
			const nineRouterModels = [{ id: 'cc/claude-sonnet-5-5', context_length: 200000 }, { id: 'my-combo' }];
			const { detected, shownModelNames } = detectedModelsOfPreset(nineRouter, nineRouterModels, kodiaDefaults);
			assert.deepStrictEqual(detected, [{ modelName: 'cc/claude-sonnet-5-5', capabilities: { contextWindow: 200000 } }, { modelName: 'my-combo' }]);
			assert.deepStrictEqual(shownModelNames, ['cc/claude-sonnet-5-5', 'my-combo']);
		});
	});
});
