/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { Event } from '../../../../../base/common/event.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { RefreshModelService } from '../../common/refreshModelService.js';
import { ILLMMessageService } from '../../common/sendLLMMessageService.js';
import { IVoidSettingsService, isNoLocalModelDetected, isUndetectedLocalProvider, LastAnswerOfProvider, ModelOption, shownModelOptionsOf } from '../../common/voidSettingsService.js';
import { defaultSettingsOfProvider, ProviderName, RefreshableProviderName, SettingsOfProvider } from '../../common/voidSettingsTypes.js';

const option = (providerName: ProviderName, modelName: string): ModelOption => ({ name: modelName, selection: { providerName, modelName } });

// a cloud model, a model of each local server, and a model of an OpenAI-compatible provider the user added
const options: ModelOption[] = [
	option('anthropic', 'claude-sonnet-5-5'),
	option('ollama', 'qwen3-coder:30b'),
	option('lmStudio', 'devstral'),
	option('vLLM', 'Qwen/Qwen3-Coder'),
	option('mlx', 'mlx-community/Qwen2.5-Coder-1.5B-Instruct-4bit'),
	option('openAICompatible-a1b2c3d4', 'gpt-oss'),
];

const noAnswer: LastAnswerOfProvider = { ollama: null, vLLM: null, lmStudio: null, mlx: null };

const shownModelNames = (autoRefreshModels: boolean, lastAnswerOf: LastAnswerOfProvider) =>
	shownModelOptionsOf(options, autoRefreshModels, lastAnswerOf).map(o => o.selection.modelName);

suite('Kodia - models of the local servers', () => {
	const store = ensureNoDisposablesAreLeakedInTestSuite();

	test('the refresh service keeps what the last check of each server found, and tells when it changes', async () => {
		// Ollama doesn't run, LM Studio lists a model; detection off, so nothing polls
		const voidSettingsService = {
			state: { globalSettings: { autoRefreshModels: false }, settingsOfProvider: defaultSettingsOfProvider },
			waitForInitState: Promise.resolve(),
			onDidChangeState: Event.None,
			setAutodetectedModels: () => { },
			setSettingOfProvider: () => { },
		} as unknown as IVoidSettingsService;
		let isOllamaRunning = false;
		const llmMessageService = {
			ollamaList: ({ onSuccess, onError }: { onSuccess: (p: { models: unknown[] }) => void, onError: (p: { error: unknown }) => void }) => isOllamaRunning ? onSuccess({ models: [] }) : onError({ error: 'connection refused' }),
			openAICompatibleList: ({ onSuccess }: { onSuccess: (p: { models: unknown[] }) => void }) => onSuccess({ models: [{ id: 'devstral' }] }),
		} as unknown as ILLMMessageService;
		const service = store.add(new RefreshModelService(voidSettingsService, llmMessageService));
		await Promise.resolve(); // the service reads the settings once they're loaded
		const changes: RefreshableProviderName[] = [];
		store.add(service.onDidChangeState(providerName => changes.push(providerName)));
		// a copy, which an assertion doesn't narrow for the next ones
		const lastAnswerOf = () => ({ ...service.lastAnswerOf });
		const click = { enableProviderOnSuccess: false, doNotFire: false };
		const poll = { enableProviderOnSuccess: true, doNotFire: true };

		assert.deepStrictEqual(lastAnswerOf(), { ollama: null, vLLM: null, lmStudio: null, mlx: null });

		service.startRefreshingModels('ollama', poll);
		service.startRefreshingModels('lmStudio', poll);
		assert.deepStrictEqual(lastAnswerOf(), { ollama: 'error', vLLM: null, lmStudio: 'finished', mlx: null });
		assert.deepStrictEqual(changes, ['ollama', 'lmStudio']);

		// a poll with the same answer tells nothing; one with a new answer does
		service.startRefreshingModels('ollama', poll);
		assert.deepStrictEqual(changes, ['ollama', 'lmStudio']);
		isOllamaRunning = true;
		service.startRefreshingModels('ollama', poll);
		assert.strictEqual(lastAnswerOf().ollama, 'finished');
		assert.deepStrictEqual(changes, ['ollama', 'lmStudio', 'ollama']);

		// a click shows 'refreshing', then its answer
		service.startRefreshingModels('ollama', click);
		assert.strictEqual(service.state.ollama.state, 'finished');
		assert.deepStrictEqual(changes, ['ollama', 'lmStudio', 'ollama', 'ollama', 'ollama']);
	});

	test('while Kodia detects local servers, the models of one show only while it runs', () => {
		assert.deepStrictEqual(shownModelNames(true, { ...noAnswer, ollama: 'finished', lmStudio: 'error' }), [
			'claude-sonnet-5-5',
			'qwen3-coder:30b',
			'gpt-oss',
		]);
		assert.strictEqual(isUndetectedLocalProvider('ollama', true, { ...noAnswer, ollama: 'finished' }), false);
		assert.strictEqual(isUndetectedLocalProvider('ollama', true, { ...noAnswer, ollama: 'error' }), true);
	});

	test('a local server not checked yet shows no model', () => {
		assert.deepStrictEqual(shownModelNames(true, noAnswer), ['claude-sonnet-5-5', 'gpt-oss']);
	});

	test('detection off, Kodia does not check the servers: their models show as before', () => {
		assert.deepStrictEqual(shownModelNames(false, noAnswer), options.map(o => o.selection.modelName));
		assert.deepStrictEqual(shownModelNames(false, { ...noAnswer, ollama: 'error' }), options.map(o => o.selection.modelName));
		assert.strictEqual(isUndetectedLocalProvider('ollama', false, { ...noAnswer, ollama: 'error' }), false);
	});

	test('cloud providers and the OpenAI-compatible providers the user added are never hidden', () => {
		assert.strictEqual(isUndetectedLocalProvider('anthropic', true, noAnswer), false);
		assert.strictEqual(isUndetectedLocalProvider('openAICompatible', true, noAnswer), false);
		assert.strictEqual(isUndetectedLocalProvider('openAICompatible-a1b2c3d4', true, noAnswer), false);
	});

	test('the menus say that Kodia detects local servers while it finds no model on one', () => {
		// Ollama has a model; MLX has none
		const settingsOfProvider: SettingsOfProvider = {
			...defaultSettingsOfProvider,
			ollama: { ...defaultSettingsOfProvider.ollama, models: [{ modelName: 'qwen3-coder:30b', type: 'autodetected', isHidden: false }] },
			mlx: { ...defaultSettingsOfProvider.mlx, models: [] },
		};
		assert.strictEqual(isNoLocalModelDetected(settingsOfProvider, true, noAnswer), true);
		assert.strictEqual(isNoLocalModelDetected(settingsOfProvider, true, { ollama: 'error', vLLM: 'error', lmStudio: 'error', mlx: 'error' }), true);
		// a server running with no model
		assert.strictEqual(isNoLocalModelDetected(settingsOfProvider, true, { ...noAnswer, mlx: 'finished' }), true);
		assert.strictEqual(isNoLocalModelDetected(settingsOfProvider, true, { ...noAnswer, ollama: 'finished' }), false);
		assert.strictEqual(isNoLocalModelDetected(settingsOfProvider, false, noAnswer), false);
	});
});
