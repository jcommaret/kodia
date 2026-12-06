/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { deepClone } from '../../../../../base/common/objects.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { getModelCapabilities } from '../../common/modelCapabilities.js';
import { displayNameOfNewOpenAICompatibleProvider, newAddedOpenAICompatibleProviderName, settingsOfProviderOfStoredState, settingsWithAddedOpenAICompatibleProvider, stateWithoutOpenAICompatibleProvider } from '../../common/openAICompatibleProviders.js';
import { modelOptionsOf } from '../../common/voidSettingsService.js';
import { AddedOpenAICompatibleProviderName, builtinProviderNameOf, cloudProviderNamesOf, defaultOverridesOfModel, defaultSettingsOfProvider, displayInfoOfProviderName, isAddedOpenAICompatibleProviderName, OptionsOfModelSelection, OverridesOfModel, providerNamesOf, SettingsOfProvider } from '../../common/voidSettingsTypes.js';

const setUp = (settings: Partial<SettingsOfProvider['openAICompatible']>): SettingsOfProvider['openAICompatible'] => ({
	...deepClone(defaultSettingsOfProvider.openAICompatible),
	_didFillInProviderSettings: true,
	...settings,
});

// what Kodia saved before there could be several OpenAI-compatible providers
const storedBefore = () => ({
	anthropic: { apiKey: 'sk-ant-key', models: [{ modelName: 'claude-sonnet-5-5', type: 'default', isHidden: false }], _didFillInProviderSettings: true },
	openAICompatible: {
		endpoint: 'http://127.0.0.1:8081/v1',
		apiKey: 'sk-local',
		headersJSON: '{"X-Team":"kodia"}',
		models: [{ modelName: 'qwen3-coder', type: 'custom', isHidden: false }],
		_didFillInProviderSettings: true,
	},
});

const emptyOptions = (): OptionsOfModelSelection => ({ 'Chat': {}, 'Ctrl+K': {}, 'Autocomplete': {}, 'Apply': {}, 'SCM': {} });

suite('Kodia - several OpenAI-compatible providers', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('an added provider is one more OpenAI-compatible provider', () => {
		assert.strictEqual(isAddedOpenAICompatibleProviderName('openAICompatible-a1b2c3d4'), true);
		assert.strictEqual(builtinProviderNameOf('openAICompatible-a1b2c3d4'), 'openAICompatible');
		assert.strictEqual(builtinProviderNameOf('openAICompatible'), 'openAICompatible');
		assert.strictEqual(builtinProviderNameOf('anthropic'), 'anthropic');
		// the Agents Window names a model `<provider>/<model>`: no slash, and no empty id
		assert.strictEqual(isAddedOpenAICompatibleProviderName('openAICompatible-'), false);
		assert.strictEqual(isAddedOpenAICompatibleProviderName('openAICompatible-a/b'), false);
		assert.strictEqual(isAddedOpenAICompatibleProviderName('openAICompatible'), false);
	});

	suite('migration of the saved settings', () => {
		test('the OpenAI-compatible provider of before is kept as the first one, with all its settings', () => {
			const settingsOfProvider = settingsOfProviderOfStoredState(storedBefore());
			const { endpoint, apiKey, headersJSON, models, displayName } = settingsOfProvider.openAICompatible;
			assert.deepStrictEqual({ endpoint, apiKey, headersJSON, models, displayName }, {
				endpoint: 'http://127.0.0.1:8081/v1',
				apiKey: 'sk-local',
				headersJSON: '{"X-Team":"kodia"}',
				models: [{ modelName: 'qwen3-coder', type: 'custom', isHidden: false }],
				displayName: undefined,
			});
			assert.strictEqual(displayInfoOfProviderName('openAICompatible', settingsOfProvider).title, 'OpenAI-Compatible');
			assert.deepStrictEqual(providerNamesOf(settingsOfProvider).filter(p => builtinProviderNameOf(p) === 'openAICompatible'), ['openAICompatible']);
		});

		test('a model selection of before still names a model of the menus', () => {
			const settingsOfProvider = settingsOfProviderOfStoredState(storedBefore());
			const selections = modelOptionsOf(settingsOfProvider).map(o => o.selection);
			assert.ok(selections.some(s => s.providerName === 'openAICompatible' && s.modelName === 'qwen3-coder'));
		});

		test('the providers the user added are kept, in the order they were added; other keys are dropped', () => {
			const stored = {
				...storedBefore(),
				'openAICompatible-zz': { endpoint: 'https://llm.example.com/v1', apiKey: 'k2', headersJSON: '{}', models: [], displayName: 'Company server', _didFillInProviderSettings: true },
				'openAICompatible-aa': { endpoint: 'http://localhost:8082/v1', apiKey: 'k3', models: [], displayName: 'llama.cpp' },
				'someProviderKodiaRemoved': { apiKey: 'x', models: [] },
				'openAICompatible-not/valid': { apiKey: 'x', models: [] },
			};
			const settingsOfProvider = settingsOfProviderOfStoredState(stored);
			const providerNames = providerNamesOf(settingsOfProvider);
			const openAICompatible = providerNames.filter(p => builtinProviderNameOf(p) === 'openAICompatible');
			assert.deepStrictEqual(openAICompatible, ['openAICompatible', 'openAICompatible-zz', 'openAICompatible-aa']);
			assert.ok(!Object.keys(settingsOfProvider).includes('someProviderKodiaRemoved'));
			assert.ok(!Object.keys(settingsOfProvider).includes('openAICompatible-not/valid'));
			assert.strictEqual(settingsOfProvider['openAICompatible-zz'].endpoint, 'https://llm.example.com/v1');
			assert.strictEqual(displayInfoOfProviderName('openAICompatible-zz', settingsOfProvider).title, 'Company server');
			// saved without its headers: it gets the default, like the first one always did
			assert.strictEqual(settingsOfProvider['openAICompatible-aa'].headersJSON, '{}');
		});

		test('a provider Kodia knows that the saved settings lack gets its defaults; models of 1.0.3 get a type', () => {
			const settingsOfProvider = settingsOfProviderOfStoredState({
				openAICompatible: { endpoint: 'http://x/v1', apiKey: 'k', models: [{ modelName: 'old-model', isDefault: false, isAutodetected: false, isHidden: false }] },
			});
			assert.deepStrictEqual(settingsOfProvider.mistral.models, defaultSettingsOfProvider.mistral.models);
			assert.strictEqual(settingsOfProvider.mistral.apiKey, '');
			assert.strictEqual(settingsOfProvider.openAICompatible.models[0].type, 'custom');
			assert.strictEqual(settingsOfProvider.openAICompatible.headersJSON, '{}');
		});

		test('nothing saved: the providers Kodia knows, and no added one', () => {
			const settingsOfProvider = settingsOfProviderOfStoredState(undefined);
			assert.deepStrictEqual(Object.keys(settingsOfProvider).filter(isAddedOpenAICompatibleProviderName), []);
			assert.strictEqual(settingsOfProvider.openAICompatible.endpoint, '');
		});
	});

	suite('adding, naming and removing', () => {
		test('a new provider gets a name no provider has, and the next free number', () => {
			const before = settingsOfProviderOfStoredState(storedBefore());
			const ids = ['taken', 'fresh'];
			const withTaken = settingsWithAddedOpenAICompatibleProvider(before, 'openAICompatible-taken', 'OpenAI-Compatible 2');
			assert.strictEqual(newAddedOpenAICompatibleProviderName(withTaken, () => ids.shift()!), 'openAICompatible-fresh');
			assert.ok(isAddedOpenAICompatibleProviderName(newAddedOpenAICompatibleProviderName(before)));

			assert.strictEqual(displayNameOfNewOpenAICompatibleProvider(before), 'OpenAI-Compatible 2');
			assert.strictEqual(displayNameOfNewOpenAICompatibleProvider(withTaken), 'OpenAI-Compatible 3');
		});

		test('a new provider is not set up, is a cloud provider, and comes after the first OpenAI-compatible one', () => {
			const before = settingsOfProviderOfStoredState(storedBefore());
			const providerName: AddedOpenAICompatibleProviderName = 'openAICompatible-new1';
			const settingsOfProvider = settingsWithAddedOpenAICompatibleProvider(before, providerName, 'OpenAI-Compatible 2');
			const added = settingsOfProvider[providerName];
			assert.deepStrictEqual({ endpoint: added.endpoint, apiKey: added.apiKey, models: added.models, displayName: added.displayName }, { endpoint: '', apiKey: '', models: [], displayName: 'OpenAI-Compatible 2' });
			assert.ok(!added._didFillInProviderSettings);
			const cloud = cloudProviderNamesOf(settingsOfProvider);
			assert.strictEqual(cloud.indexOf(providerName), cloud.indexOf('openAICompatible') + 1);
			// not set up: none of its models in the menus
			assert.ok(!modelOptionsOf(settingsOfProvider).some(o => o.selection.providerName === providerName));
		});

		test('a renamed provider shows with its name; an empty name falls back to the default', () => {
			const settingsOfProvider = settingsWithAddedOpenAICompatibleProvider(settingsOfProviderOfStoredState(storedBefore()), 'openAICompatible-r', '  My GPU box  ');
			assert.strictEqual(displayInfoOfProviderName('openAICompatible-r', settingsOfProvider).title, 'My GPU box');
			settingsOfProvider['openAICompatible-r'] = { ...settingsOfProvider['openAICompatible-r'], displayName: ' ' };
			assert.strictEqual(displayInfoOfProviderName('openAICompatible-r', settingsOfProvider).title, 'OpenAI-Compatible');
			// without the settings (an error message of the main process...), the default name
			assert.strictEqual(displayInfoOfProviderName('openAICompatible-r').title, 'OpenAI-Compatible');
		});

		test('two OpenAI-compatible providers are distinct providers in the model menus', () => {
			const settingsOfProvider = {
				...settingsOfProviderOfStoredState(storedBefore()),
				'openAICompatible-b': setUp({ endpoint: 'http://b/v1', apiKey: 'kb', displayName: 'Server B', models: [{ modelName: 'qwen3-coder', type: 'custom', isHidden: false }, { modelName: 'only-on-b', type: 'custom', isHidden: false }] }),
			} as SettingsOfProvider;
			const options = modelOptionsOf(settingsOfProvider).filter(o => builtinProviderNameOf(o.selection.providerName) === 'openAICompatible');
			assert.deepStrictEqual(options, [
				{ name: 'qwen3-coder (OpenAI-Compatible)', selection: { providerName: 'openAICompatible', modelName: 'qwen3-coder' } },
				{ name: 'qwen3-coder (Server B)', selection: { providerName: 'openAICompatible-b', modelName: 'qwen3-coder' } },
				{ name: 'only-on-b', selection: { providerName: 'openAICompatible-b', modelName: 'only-on-b' } },
			]);
		});

		test('a model of an added provider has its own overrides', () => {
			const overridesOfModel: OverridesOfModel = { ...deepClone(defaultOverridesOfModel), 'openAICompatible-b': { 'qwen3-coder': { contextWindow: 12_345 } } };
			assert.strictEqual(getModelCapabilities('openAICompatible-b', 'qwen3-coder', overridesOfModel).contextWindow, 12_345);
			assert.notStrictEqual(getModelCapabilities('openAICompatible', 'qwen3-coder', overridesOfModel).contextWindow, 12_345);
		});

		test('removing an added provider removes it, with the options and overrides of its models', () => {
			const settingsOfProvider = {
				...settingsOfProviderOfStoredState(storedBefore()),
				'openAICompatible-b': setUp({ endpoint: 'http://b/v1', apiKey: 'kb', models: [{ modelName: 'm', type: 'custom', isHidden: false }] }),
			} as SettingsOfProvider;
			const optionsOfModelSelection = emptyOptions();
			optionsOfModelSelection.Chat = { 'openAICompatible-b': { m: { reasoningEnabled: true } }, anthropic: { 'claude-sonnet-5-5': { reasoningEnabled: true } } };
			const overridesOfModel: OverridesOfModel = { ...deepClone(defaultOverridesOfModel), 'openAICompatible-b': { m: { contextWindow: 1000 } } };

			const after = stateWithoutOpenAICompatibleProvider({ settingsOfProvider, optionsOfModelSelection, overridesOfModel }, 'openAICompatible-b');
			assert.ok(!('openAICompatible-b' in after.settingsOfProvider));
			assert.ok(!('openAICompatible-b' in after.overridesOfModel));
			assert.deepStrictEqual(after.optionsOfModelSelection.Chat, { anthropic: { 'claude-sonnet-5-5': { reasoningEnabled: true } } });
			// the others are untouched
			assert.strictEqual(after.settingsOfProvider.openAICompatible.endpoint, 'http://127.0.0.1:8081/v1');
			assert.ok(!modelOptionsOf(after.settingsOfProvider).some(o => o.selection.providerName === 'openAICompatible-b'));
			// the state it was given is not changed
			assert.ok('openAICompatible-b' in settingsOfProvider);
		});

		test('removing the first one sets it back to how it was before the user set it up', () => {
			const settingsOfProvider = settingsOfProviderOfStoredState(storedBefore());
			settingsOfProvider.openAICompatible = { ...settingsOfProvider.openAICompatible, displayName: 'Old server' };
			const overridesOfModel: OverridesOfModel = { ...deepClone(defaultOverridesOfModel), openAICompatible: { 'qwen3-coder': { contextWindow: 1000 } } };
			const optionsOfModelSelection = emptyOptions();
			optionsOfModelSelection.Chat = { openAICompatible: { 'qwen3-coder': { reasoningEnabled: true } } };

			const after = stateWithoutOpenAICompatibleProvider({ settingsOfProvider, optionsOfModelSelection, overridesOfModel }, 'openAICompatible');
			assert.deepStrictEqual(after.settingsOfProvider.openAICompatible, defaultSettingsOfProvider.openAICompatible);
			assert.deepStrictEqual(after.overridesOfModel.openAICompatible, {});
			assert.deepStrictEqual(after.optionsOfModelSelection.Chat, {});
			assert.strictEqual(displayInfoOfProviderName('openAICompatible', after.settingsOfProvider).title, 'OpenAI-Compatible');
			assert.strictEqual(after.settingsOfProvider.anthropic.apiKey, 'sk-ant-key');
		});
	});
});
