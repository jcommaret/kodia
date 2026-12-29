/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { deepClone } from '../../../../../base/common/objects.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { getModelCapabilities, setDetectedModelOptions } from '../../common/modelCapabilities.js';
import { ModelsDevFactsOfModel, modelsDevFactsOfModels, ModelsDevResponse } from '../../common/modelsDev.js';
import { defaultOverridesOfModel, defaultSettingsOfProvider, ProviderName } from '../../common/voidSettingsTypes.js';

const response: ModelsDevResponse = {
	openai: {
		models: {
			'gpt-9': { limit: { context: 800_000, output: 100_000 }, cost: { input: 3, output: 9 }, modalities: { input: ['text', 'image'] }, tool_call: true, reasoning_options: [{ type: 'effort', values: ['low', 'medium'] }] },
			'gpt-6.1-sol': { limit: { context: 123_000, output: 123_000 }, cost: { input: 1, output: 2, cache_read: 0.5 } },
		},
	},
};

const save = (providerName: ProviderName, modelsDev: ModelsDevFactsOfModel | undefined) => {
	const settings = deepClone(defaultSettingsOfProvider);
	settings[providerName].modelsDev = modelsDev;
	setDetectedModelOptions(settings);
};

suite('Kodia - models.dev', () => {
	ensureNoDisposablesAreLeakedInTestSuite();
	teardown(() => save('openAI', undefined));

	test('reads the facts of the models a provider has, by their names, a dated snapshot by its model\'s', () => {
		const facts = modelsDevFactsOfModels(response, 'openAI', ['GPT-9', 'gpt-9-2027-01-01', 'unknown']);
		assert.deepStrictEqual(Object.keys(facts), ['GPT-9', 'gpt-9-2027-01-01']);
		assert.deepStrictEqual(facts['GPT-9'], { contextWindow: 800_000, maxOutput: 100_000, cost: { input: 3, output: 9 }, vision: true, pdf: false, tools: true, efforts: ['low', 'medium'] });
		assert.deepStrictEqual(modelsDevFactsOfModels({}, 'openAI', ['gpt-9']), {});
	});

	test('a catalog model takes its numbers, and keeps how it is talked to', () => {
		const before = getModelCapabilities('openAI', 'gpt-6.1-sol', undefined);
		save('openAI', modelsDevFactsOfModels(response, 'openAI', ['gpt-6.1-sol']));
		const after = getModelCapabilities('openAI', 'gpt-6.1-sol', undefined);
		assert.deepStrictEqual(
			[after.contextWindow, after.reservedOutputTokenSpace, after.cost, after.specialToolFormat, after.reasoningCapabilities],
			// an output as large as the window isn't reserved
			[123_000, before.reservedOutputTokenSpace, { input: 1, output: 2, cache_read: 0.5 }, before.specialToolFormat, before.reasoningCapabilities]);
	});

	test('a model Kodia never heard of is known from models.dev, and the user\'s overrides win', () => {
		save('openAI', modelsDevFactsOfModels(response, 'openAI', ['gpt-9']));
		const model = getModelCapabilities('openAI', 'gpt-9', { ...defaultOverridesOfModel, openAI: { 'gpt-9': { contextWindow: 10_000 } } });
		assert.deepStrictEqual(
			[model.isUnrecognizedModel, model.contextWindow, model.reservedOutputTokenSpace, model.specialToolFormat, model.supportsSystemMessage, model.supportsVision],
			[false, 10_000, 100_000, 'openai-style', 'developer-role', true]);
		assert.deepStrictEqual(model.reasoningCapabilities && model.reasoningCapabilities.reasoningSlider, { type: 'effort_slider', values: ['low', 'medium'], default: 'medium' });
	});
});
