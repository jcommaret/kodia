/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { INativeHostService, IVoidHostProvider, IVoidHostSettings } from '../../../../platform/native/common/native.js';
import { isDark } from '../../../../platform/theme/common/theme.js';
import { IThemeService } from '../../../../platform/theme/common/themeService.js';
import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
import { registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { toolApprovalTypes } from '../common/toolsServiceTypes.js';
import { IVoidSettingsService } from '../common/voidSettingsService.js';
import { builtinProviderNameOf, displayInfoOfProviderName, ProviderName, providerNamesOf } from '../common/voidSettingsTypes.js';

// Void's (models.dev's) names of the providers a key is enough for
const voidIdOfKeyed: { [providerName: string]: string } = { anthropic: 'anthropic', openAI: 'openai', gemini: 'google', xAI: 'xai', deepseek: 'deepseek', mistral: 'mistral', groq: 'groq', openRouter: 'openrouter' };
// the local servers Void finds by itself
const voidIdOfDetected: { [providerName: string]: string } = { ollama: 'ollama', lmStudio: 'lmstudio' };
// those it is given as OpenAI-compatible addresses; the others' endpoints already end where the API starts
const needsV1: readonly string[] = ['vLLM', 'mlx', 'liteLLM'];
const given: readonly string[] = [...needsV1, 'openAICompatible'];

// Kodia: sends Void's window Kodia's providers, chat model, approval and theme, at startup and at each change.
// Bedrock, Vertex and Azure sign in another way in Void: they are not sent.
export class VoidAppSyncContrib extends Disposable {
	static readonly ID = 'workbench.contrib.kodia.voidAppSync';

	private _sent: string | undefined;

	constructor(
		@IVoidSettingsService private readonly voidSettingsService: IVoidSettingsService,
		@INativeHostService private readonly nativeHostService: INativeHostService,
		@IThemeService private readonly themeService: IThemeService,
		@IConfigurationService private readonly configurationService: IConfigurationService,
	) {
		super();

		this.voidSettingsService.waitForInitState.then(() => {
			this._send();
			this._register(this.voidSettingsService.onDidChangeState(() => this._send()));
			this._register(this.themeService.onDidColorThemeChange(() => this._send()));
		});
	}

	private _send(): void {
		const settings = this._settings();
		const json = JSON.stringify(settings);
		if (json === this._sent) return;
		this._sent = json;
		this.nativeHostService.setVoidSettings(settings);
	}

	private _settings(): IVoidHostSettings {
		const { settingsOfProvider, modelSelectionOfFeature, globalSettings, _modelOptions } = this.voidSettingsService.state;
		const providers: IVoidHostProvider[] = [];
		for (const from of providerNamesOf(settingsOfProvider)) {
			const builtin = builtinProviderNameOf(from);
			const { apiKey, endpoint } = settingsOfProvider[from] as { apiKey?: string; endpoint?: string };
			const keyed = voidIdOfKeyed[builtin];
			if (keyed) {
				if (apiKey) providers.push({ from, kind: 'key', provider: keyed, key: apiKey });
				continue;
			}
			const models = _modelOptions.filter(o => o.selection.providerName === from).map(o => o.selection.modelName);
			if (!given.includes(builtin) || !endpoint || !models.length) continue;
			const base = endpoint.replace(/\/+$/, '');
			const baseURL = needsV1.includes(builtin) && !base.endsWith('/v1') ? `${base}/v1` : base;
			providers.push({ from, kind: 'custom', name: displayInfoOfProviderName(from as ProviderName, settingsOfProvider).title, baseURL, key: apiKey ?? '', models });
		}

		const selected = modelSelectionOfFeature['Chat'];
		const provider = selected && (voidIdOfKeyed[selected.providerName] ?? voidIdOfDetected[selected.providerName]);
		return {
			providers,
			model: selected ? { from: selected.providerName, ...(provider ? { provider } : {}), model: selected.modelName } : null,
			// Void has one switch: on only when Kodia approves everything by itself
			autoApprove: [...toolApprovalTypes].every(type => !!globalSettings.autoApprove[type]),
			theme: this.configurationService.getValue<boolean>('window.autoDetectColorScheme') ? 'system' : isDark(this.themeService.getColorTheme().type) ? 'dark' : 'light',
		};
	}
}

registerWorkbenchContribution2(VoidAppSyncContrib.ID, VoidAppSyncContrib, WorkbenchPhase.Eventually);
