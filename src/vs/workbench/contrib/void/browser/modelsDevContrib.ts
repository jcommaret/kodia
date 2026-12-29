/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { mainWindow } from '../../../../base/browser/window.js';
import { IntervalTimer } from '../../../../base/common/async.js';
import { CancellationToken } from '../../../../base/common/cancellation.js';
import { Disposable } from '../../../../base/common/lifecycle.js';
import { ILogService } from '../../../../platform/log/common/log.js';
import { asJson, IRequestService } from '../../../../platform/request/common/request.js';
import { registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { MODELS_DEV_URL, modelsDevFactsOfModels, modelsDevProviderNames, ModelsDevResponse } from '../common/modelsDev.js';
import { IVoidSettingsService } from '../common/voidSettingsService.js';

const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;

// Kodia: reads models.dev and saves what it says of each cloud provider's models with that provider's settings. As with
// OpenRouter's list, only once a cloud provider is set up: until then, Kodia contacts no one.
export class ModelsDevContrib extends Disposable {
	static readonly ID = 'workbench.contrib.kodia.modelsDev';

	private _response: Promise<ModelsDevResponse | undefined> | undefined;
	private _saving: Promise<void> = Promise.resolve();

	constructor(
		@IVoidSettingsService private readonly voidSettingsService: IVoidSettingsService,
		@IRequestService private readonly requestService: IRequestService,
		@ILogService private readonly logService: ILogService,
	) {
		super();

		this.voidSettingsService.waitForInitState.then(() => {
			this._update();
			// a first provider set up, or a model added to one
			this._register(this.voidSettingsService.onDidChangeState(() => this._update()));
			this._register(new IntervalTimer()).cancelAndSet(() => {
				this._response = undefined;
				this._update();
			}, REFRESH_INTERVAL_MS, mainWindow);
		});
	}

	private _update(): void {
		this._saving = this._saving.then(() => this._save()).catch(e => this.logService.info('[Kodia] Could not save what models.dev says', e));
	}

	private async _save(): Promise<void> {
		const { settingsOfProvider } = this.voidSettingsService.state;
		const setUp = modelsDevProviderNames.filter(providerName => settingsOfProvider[providerName]._didFillInProviderSettings);
		if (!setUp.length) return;
		const response = await (this._response ??= this._fetch());
		if (!response) return;
		for (const providerName of setUp) {
			const { models, modelsDev } = this.voidSettingsService.state.settingsOfProvider[providerName];
			const facts = modelsDevFactsOfModels(response, providerName, models.map(m => m.modelName));
			// every window reads it: only a change is saved
			if (Object.keys(facts).length && JSON.stringify(facts) !== JSON.stringify(modelsDev)) {
				await this.voidSettingsService.setSettingOfProvider(providerName, 'modelsDev', facts);
			}
		}
	}

	private async _fetch(): Promise<ModelsDevResponse | undefined> {
		try {
			const context = await this.requestService.request({ type: 'GET', url: MODELS_DEV_URL, callSite: 'kodia.modelsDev' }, CancellationToken.None);
			return await asJson<ModelsDevResponse>(context) ?? undefined;
		} catch (e) {
			// offline: what was read last time stays
			this.logService.info('[Kodia] Could not read models.dev', e);
			return undefined;
		}
	}
}

registerWorkbenchContribution2(ModelsDevContrib.ID, ModelsDevContrib, WorkbenchPhase.Eventually);
