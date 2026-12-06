/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { RunOnceScheduler } from '../../../../base/common/async.js';
import { Disposable } from '../../../../base/common/lifecycle.js';
import { ProxyChannel } from '../../../../base/parts/ipc/common/ipc.js';
import { IMainProcessService } from '../../../../platform/ipc/common/mainProcessService.js';
import { ILogService } from '../../../../platform/log/common/log.js';
import { INotificationService, Severity } from '../../../../platform/notification/common/notification.js';
import { registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { defaultModelsOfProvider } from '../common/modelCapabilities.js';
import { INineRouterMainService, NINE_ROUTER_CHANNEL } from '../common/nineRouterTypes.js';
import { detectedModelsOfPreset, presetOfId } from '../common/openAICompatiblePresets.js';
import { ILLMMessageService } from '../common/sendLLMMessageService.js';
import { IVoidSettingsService } from '../common/voidSettingsService.js';
import { isOpenAICompatibleProviderName, nonlocalProviderNames, OpenAICompatibleProviderName, providerNamesOf } from '../common/voidSettingsTypes.js';

const LIST_DELAY_MS = 2_000; // a key being typed or pasted

// the models Kodia offers by default for the cloud providers it knows: those of a router that start switched on
const kodiaDefaultModelNames: readonly string[] = nonlocalProviderNames.flatMap(providerName => defaultModelsOfProvider[providerName]);

// Kodia: for an OpenAI-compatible provider added from a preset (9router, Mammouth AI...), lists the models of its API
// once it's set up, and again when its base URL or key changes. For 9router, starts it when it doesn't answer (when
// Kodia starts, and when the provider is added) and fills in its API key when the provider has none.
export class OpenAICompatiblePresetsContrib extends Disposable {
	static readonly ID = 'workbench.contrib.kodia.openAICompatiblePresets';

	private readonly _nineRouter: INineRouterMainService;
	// what each provider's models were listed with (its base URL and key), and its 9router started with
	private readonly _listedWith = new Map<OpenAICompatibleProviderName, string>();
	private readonly _nineRouterEnsured = new Map<OpenAICompatibleProviderName, { endpoint: string; hadKey: boolean }>();
	private readonly _listSchedulers = new Map<OpenAICompatibleProviderName, RunOnceScheduler>();

	constructor(
		@IVoidSettingsService private readonly _voidSettingsService: IVoidSettingsService,
		@ILLMMessageService private readonly _llmMessageService: ILLMMessageService,
		@IMainProcessService mainProcessService: IMainProcessService,
		@INotificationService private readonly _notificationService: INotificationService,
		@ILogService private readonly _logService: ILogService,
	) {
		super();
		this._nineRouter = ProxyChannel.toService<INineRouterMainService>(mainProcessService.getChannel(NINE_ROUTER_CHANNEL));
		this._voidSettingsService.waitForInitState.then(() => {
			this._update();
			this._register(this._voidSettingsService.onDidChangeState(() => this._update()));
		});
	}

	private _update(): void {
		const { settingsOfProvider } = this._voidSettingsService.state;
		for (const providerName of providerNamesOf(settingsOfProvider)) {
			if (!isOpenAICompatibleProviderName(providerName)) {
				continue;
			}
			const { preset: presetId, endpoint, apiKey, _didFillInProviderSettings } = settingsOfProvider[providerName];
			const preset = presetOfId(presetId);
			if (!preset) {
				continue;
			}
			// 9router: when Kodia starts or the provider is added, at another base URL, and when the user empties its key
			if (preset.id === '9router') {
				const ensured = this._nineRouterEnsured.get(providerName);
				this._nineRouterEnsured.set(providerName, { endpoint, hadKey: !!apiKey });
				if (!ensured || ensured.endpoint !== endpoint || (ensured.hadKey && !apiKey)) {
					this._ensureNineRouter(providerName, endpoint);
				}
			}
			const listedWith = `${endpoint}\n${apiKey}`;
			if (_didFillInProviderSettings && this._listedWith.get(providerName) !== listedWith) {
				this._listedWith.set(providerName, listedWith);
				this._listScheduler(providerName).schedule();
			}
		}
	}

	private _listScheduler(providerName: OpenAICompatibleProviderName): RunOnceScheduler {
		let scheduler = this._listSchedulers.get(providerName);
		if (!scheduler) {
			scheduler = this._register(new RunOnceScheduler(() => this._listModels(providerName), LIST_DELAY_MS));
			this._listSchedulers.set(providerName, scheduler);
		}
		return scheduler;
	}

	private _listModels(providerName: OpenAICompatibleProviderName): void {
		const preset = presetOfId(this._voidSettingsService.state.settingsOfProvider[providerName]?.preset);
		if (!preset) {
			return; // removed meanwhile
		}
		this._llmMessageService.openAICompatibleList({
			providerName,
			onSuccess: ({ models }) => {
				if (!this._voidSettingsService.state.settingsOfProvider[providerName]) {
					return;
				}
				const { detected, shownModelNames } = detectedModelsOfPreset(preset, models, kodiaDefaultModelNames);
				this._voidSettingsService.setDetectedModels(providerName, detected, shownModelNames);
			},
			onError: ({ error }) => {
				// listed again at the next change of the settings: 9router being started, a key fixed...
				this._listedWith.delete(providerName);
				this._logService.info(`[Kodia] Could not list the models of ${preset.title}`, error);
			},
		});
	}

	private async _ensureNineRouter(providerName: OpenAICompatibleProviderName, endpoint: string): Promise<void> {
		const getKey = !this._voidSettingsService.state.settingsOfProvider[providerName]?.apiKey;
		const result = await this._nineRouter.ensureReady({ endpoint, getKey });
		const settings = this._voidSettingsService.state.settingsOfProvider[providerName];
		if (!settings || settings.endpoint !== endpoint) {
			return; // removed, or pointed elsewhere, meanwhile
		}
		if (!result.ok) {
			if (result.reason !== 'not-local') {
				this._notificationService.notify({ severity: Severity.Warning, message: `9router: ${result.errorMessage}`, source: 'Kodia' });
			}
			return;
		}
		if (!settings.apiKey && result.apiKey) {
			await this._voidSettingsService.setSettingOfProvider(providerName, 'apiKey', result.apiKey);
		} else if (result.action === 'started') {
			// listed before 9router answered: listed again
			this._listedWith.delete(providerName);
			this._update();
		}
	}
}

registerWorkbenchContribution2(OpenAICompatiblePresetsContrib.ID, OpenAICompatiblePresetsContrib, WorkbenchPhase.Eventually);
