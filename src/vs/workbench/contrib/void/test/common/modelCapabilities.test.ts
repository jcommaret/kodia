/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { catalogModelsOfProvider, defaultModelsOfProvider, getModelCapabilities, getReservedOutputTokenSpace, ModelOverrides } from '../../common/modelCapabilities.js';
import { BuiltinProviderName, defaultOverridesOfModel, OverridesOfModel, ProviderName } from '../../common/voidSettingsTypes.js';

// the default (empty) overrides, plus one model's
const overridesWith = (providerName: ProviderName, modelName: string, overrides: Partial<ModelOverrides>): OverridesOfModel =>
	({ ...defaultOverridesOfModel, [providerName]: { [modelName]: overrides } });

suite('Kodia - model capabilities', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('recognizes dated, cased and suffixed names of known models', () => {
		const cases: [ProviderName, string, string][] = [
			['anthropic', 'claude-sonnet-5-5-20261001', 'claude-sonnet-5-5'],
			['anthropic', 'Claude-Sonnet-5-5', 'claude-sonnet-5-5'],
			// sonnet-5-5 must not be taken for sonnet-5, nor the other way around
			['anthropic', 'claude-sonnet-5', 'claude-sonnet-5'],
			['openAI', 'GPT-6.1-Sol', 'gpt-6.1-sol'],
			['openAI', 'gpt-6-sol', 'gpt-6-sol'],
			['mistral', 'mistral-large-4-0', 'mistral-large-4'],
			['mistral', 'Mistral-Large-4', 'mistral-large-4'],
			// fable-5-2 must not be taken for fable-5, nor haiku-5-5 for another Claude
			['liteLLM', 'anthropic/claude-fable-5-2', 'claude-fable-5-2'],
			['liteLLM', 'anthropic/claude-haiku-5-5', 'claude-haiku-5-5'],
		];
		for (const [providerName, modelName, expected] of cases) {
			assert.strictEqual(getModelCapabilities(providerName, modelName, undefined).recognizedModelName, expected, `${providerName}/${modelName}`);
		}
	});

	test('recognizes the open-weight families local servers serve, under Ollama\'s and Hugging Face\'s names', () => {
		const cases: [ProviderName, string, string][] = [
			['ollama', 'qwen3.8:27b', 'qwen3.8'],
			['ollama', 'qwen3.6:35b', 'qwen3.6'],
			['mlx', 'mlx-community/Qwen3.5-9B-4bit', 'qwen3.5'],
			// a dash is Qwen3's size, not a version: Qwen3 8B
			['lmStudio', 'qwen/qwen3-8b', 'qwen3'],
			['ollama', 'qwen3-coder:30b', 'qwen3-coder'],
			['ollama', 'qwen3-coder-next:latest', 'qwen3-coder'],
			['ollama', 'qwen2.5-coder:7b-base', 'qwen2.5coder'],
			// 32b holds a 3, which used to make Qwen 2.5 a thinking Qwen3
			['ollama', 'qwen2.5:32b', 'qwen2.5'],
			['ollama', 'gpt-oss:20b', 'gpt-oss'],
			['lmStudio', 'openai/gpt-oss-120b', 'gpt-oss'],
			// the R1 distills are not DeepSeek's V4 API models
			['ollama', 'deepseek-r1:8b', 'deepseekR1'],
			['vLLM', 'deepseek-ai/DeepSeek-R1-Distill-Qwen-7B', 'deepseekR1'],
			['ollama', 'gemma4:e4b', 'gemma4'],
			['lmStudio', 'google/gemma-3-12b', 'gemma3'],
			['ollama', 'gemma3n:e2b', 'gemma3n'],
			['ollama', 'gemma2:9b', 'gemma'],
			['ollama', 'llama3.1:8b', 'llama3.1'],
			['vLLM', 'meta-llama/Llama-3.3-70B-Instruct', 'llama3.3'],
			['ollama', 'llama3:8b', 'llama3'],
			['ollama', 'mistral:7b', 'mistral-7b'],
			['ollama', 'mistral-nemo:12b', 'mistral-nemo'],
			['ollama', 'mistral-small3.2:24b', 'mistral-small3.2'],
			['ollama', 'devstral-small-2:24b', 'devstral-small-2'],
			['ollama', 'phi4-mini:3.8b', 'phi4-mini'],
			['ollama', 'phi4-reasoning:14b', 'phi4-reasoning'],
			['lmStudio', 'microsoft/phi-4', 'phi4'],
			['ollama', 'glm-4.7-flash:latest', 'glm-4.7'],
		];
		for (const [providerName, modelName, expected] of cases) {
			const capabilities = getModelCapabilities(providerName, modelName, undefined);
			assert.strictEqual(capabilities.recognizedModelName, expected, `${providerName}/${modelName}`);
			assert.strictEqual(capabilities.modelName, modelName, `${providerName}/${modelName}: the request keeps the model's own name`);
		}

		// what used to go wrong with them
		assert.strictEqual(getModelCapabilities('ollama', 'deepseek-r1:8b', undefined).contextWindow, 131_072, 'not V4 Flash\'s million tokens');
		assert.strictEqual(getModelCapabilities('ollama', 'qwen2.5:32b', undefined).reasoningCapabilities, false);
		const gptOss = getModelCapabilities('vLLM', 'openai/gpt-oss-20b', undefined).reasoningCapabilities;
		assert.deepStrictEqual(gptOss && gptOss.reasoningSlider, { type: 'effort_slider', values: ['low', 'medium', 'high'], default: 'medium' });
		// a local Mistral Small 3.2 has no reasoning, unlike Mistral's API Small 4
		assert.strictEqual(getModelCapabilities('ollama', 'mistral-small3.2:24b', undefined).reasoningCapabilities, false);
		assert.strictEqual(getModelCapabilities('ollama', 'qwen3.8:27b', undefined).specialToolFormat, 'openai-style');
	});

	test('every catalog model is recognized, with consistent prices and media flags', () => {
		for (const [providerName, modelNames] of Object.entries(catalogModelsOfProvider) as [ProviderName, readonly string[]][]) {
			for (const modelName of modelNames) {
				const capabilities = getModelCapabilities(providerName, modelName, undefined);
				const label = `${providerName}/${modelName}`;
				assert.strictEqual(capabilities.isUnrecognizedModel, false, `${label} is a catalog model but isn't recognized`);
				if (capabilities.cost.cache_read !== undefined) {
					assert.ok(capabilities.cost.cache_read <= capabilities.cost.input, `${label}: cache reads cost more than input`);
				}
				// a model that reads PDFs reads images too: PDF pages are sent as images by the providers
				if (capabilities.supportsPDF) {
					assert.ok(capabilities.supportsVision, `${label}: supportsPDF without supportsVision`);
				}
			}
		}
	});

	test('a retired or deprecated model a user still has goes to the provider\'s replacement', () => {
		const cases: [ProviderName, string, string][] = [
			['anthropic', 'claude-3-7-sonnet-20250219', 'claude-sonnet-5-5'],
			['anthropic', 'claude-sonnet-4-5-20250929', 'claude-sonnet-5-5'],
			['openAI', 'gpt-5.4-nano', 'gpt-6-luna'],
			['gemini', 'gemini-2.5-pro', 'gemini-3.1-pro-preview'],
			['gemini', 'gemini-2.5-flash', 'gemini-3.6-flash'],
			['gemini', 'gemini-2.5-flash-lite', 'gemini-3.5-flash-lite'],
			['gemini', 'gemini-3.7-flash', 'gemini-3.8-flash'],
			['gemini', 'gemini-3.5-flash', 'gemini-3.6-flash'],
			['gemini', 'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'],
			['mistral', 'zai-glm-5-2', 'zai-glm-5-3'],
			['groq', 'qwen/qwen3.6-27b', 'qwen/qwen3.8-27b'],
			['groq', 'qwen/qwen3-32b', 'qwen/qwen3.8-27b'],
			['groq', 'llama-3.3-70b-versatile', 'openai/gpt-oss-120b'],
			['groq', 'llama-3.1-8b-instant', 'openai/gpt-oss-20b'],
			['deepseek', 'deepseek-v4-flash', 'deepseek-flash'],
		];
		for (const [providerName, modelName, replacement] of cases) {
			const capabilities = getModelCapabilities(providerName, modelName, undefined);
			assert.strictEqual(capabilities.isUnrecognizedModel, false, `${providerName}/${modelName}`);
			// the request goes to the replacement, with its capabilities
			assert.strictEqual(capabilities.modelName, replacement, `${providerName}/${modelName}`);
			assert.strictEqual(capabilities.recognizedModelName, replacement, `${providerName}/${modelName}`);
		}
		// retired with no replacement: unrecognized, so Groq's error says the model is gone
		assert.strictEqual(getModelCapabilities('groq', 'groq/compound', undefined).isUnrecognizedModel, true);
	});

	test('each provider has one default model, from the catalog', () => {
		for (const [providerName, modelNames] of Object.entries(defaultModelsOfProvider) as [BuiltinProviderName, readonly string[]][]) {
			assert.ok(modelNames.length <= 1, `${providerName} has ${modelNames.length} default models`);
			for (const modelName of modelNames) {
				assert.ok((catalogModelsOfProvider[providerName] as readonly string[]).includes(modelName), `${providerName}/${modelName} isn't in the catalog`);
			}
		}
	});

	test('Mistral bills prompt-cache hits at 10% of the input price', () => {
		for (const modelName of catalogModelsOfProvider.mistral) {
			if (modelName.startsWith('zai-glm')) {
				continue; // GLM is priced by Z.ai
			}
			const { cost } = getModelCapabilities('mistral', modelName, undefined);
			assert.ok(cost.cache_read !== undefined, `mistral/${modelName} has no cache_read price`);
			// published prices are rounded to the cent
			assert.ok(Math.abs(cost.cache_read - cost.input / 10) <= 0.005, `mistral/${modelName}: cache_read should be about input / 10`);
		}
	});

	test('detects vision from the model name for models outside the catalog', () => {
		const cases: [ProviderName, string, boolean][] = [
			// vision models served by local servers
			['ollama', 'llava:13b', true],
			['ollama', 'qwen2.5vl:7b', true],
			['ollama', 'qwen3-vl:8b', true],
			['ollama', 'llama3.2-vision:11b', true],
			['ollama', 'gemma3:27b', true],
			['ollama', 'llama4:scout', true],
			['ollama', 'minicpm-v', true],
			['ollama', 'moondream', true],
			['ollama', 'mistral-small3.1', true],
			['ollama', 'qwen3.8:27b', true],
			['mlx', 'mlx-community/Qwen3.5-0.8B-4bit', true],
			['ollama', 'gemma4:e2b', true],
			['ollama', 'devstral-small-2:24b', true],
			['lmStudio', 'google/gemma-3-12b', true],
			['vLLM', 'Qwen/Qwen2.5-VL-7B-Instruct', true],
			// text-only models of families that also have vision models
			['ollama', 'gemma3:1b', false],
			['ollama', 'gemma3:270m', false],
			['ollama', 'mistral:7b', false],
			['lmStudio', 'qwen/qwen3-8b', false],
			['ollama', 'qwen3-coder:30b', false],
			['ollama', 'gpt-oss:20b', false],
			['ollama', 'deepseek-r1:14b', false],
			['ollama', 'llama3.1:8b', false],
			['vLLM', 'meta-llama/Llama-3.3-70B-Instruct', false],
			['openAICompatible', 'some-random-model', false],
			// cloud names outside the catalog
			['openRouter', 'anthropic/claude-opus-9', true],
			['openRouter', 'google/gemini-4-pro', true],
			['openRouter', 'meta-llama/llama-3.3-70b-instruct', false],
			// retired, served by deepseek-flash, which reads images
			['deepseek', 'deepseek-v4-flash-vision-exp', true],
			['deepseek', 'deepseek-v4-flash', true],
		];
		for (const [providerName, modelName, expected] of cases) {
			assert.strictEqual(!!getModelCapabilities(providerName, modelName, undefined).supportsVision, expected, `${providerName}/${modelName}`);
		}
	});

	test('a per-model override wins over the detected capabilities', () => {
		const overrides = overridesWith('ollama', 'mistral:7b', { supportsVision: true });
		assert.strictEqual(getModelCapabilities('ollama', 'mistral:7b', overrides).supportsVision, true);
	});

	test('reserves the model\'s output limit, unless reasoning sets its own', () => {
		const modelName = 'claude-opus-5-5';
		const { reservedOutputTokenSpace, reasoningCapabilities } = getModelCapabilities('anthropic', modelName, undefined);
		assert.ok(reasoningCapabilities, 'expected a reasoning model');
		// no reasoning-specific reserve: reasoning on or off keeps the model's limit (it used to drop to 8192)
		assert.strictEqual(getReservedOutputTokenSpace('anthropic', modelName, { isReasoningEnabled: true, overridesOfModel: undefined }), reservedOutputTokenSpace);

		const overrides = overridesWith('anthropic', modelName, { reasoningCapabilities: { ...reasoningCapabilities, reasoningReservedOutputTokenSpace: 32_000 } });
		assert.strictEqual(getReservedOutputTokenSpace('anthropic', modelName, { isReasoningEnabled: true, overridesOfModel: overrides }), 32_000);
		assert.strictEqual(getReservedOutputTokenSpace('anthropic', modelName, { isReasoningEnabled: false, overridesOfModel: overrides }), reservedOutputTokenSpace);
	});
});
