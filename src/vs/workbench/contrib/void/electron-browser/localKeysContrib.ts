/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { Disposable } from '../../../../base/common/lifecycle.js';
import { joinPath } from '../../../../base/common/resources.js';
import { process } from '../../../../base/parts/sandbox/electron-browser/globals.js';
import { IFileService } from '../../../../platform/files/common/files.js';
import { ILogService } from '../../../../platform/log/common/log.js';
import { IStorageService, StorageScope, StorageTarget } from '../../../../platform/storage/common/storage.js';
import { registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { IPathService } from '../../../services/path/common/pathService.js';
import { localKeyOf, localKeySources } from '../common/localKeys.js';
import { IVoidSettingsService } from '../common/voidSettingsService.js';

const IMPORTED_STORAGE_KEY = 'kodia.localKeys.imported';

// Kodia: a provider with no key takes the one Claude Code, Codex or Mistral Vibe keeps on this computer. Once only: a key
// the user then removes stays removed.
export class LocalKeysContrib extends Disposable {
	static readonly ID = 'workbench.contrib.kodia.localKeys';

	constructor(
		@IVoidSettingsService private readonly voidSettingsService: IVoidSettingsService,
		@IFileService private readonly fileService: IFileService,
		@IPathService private readonly pathService: IPathService,
		@IStorageService private readonly storageService: IStorageService,
		@ILogService private readonly logService: ILogService,
	) {
		super();
		this._import().catch(e => this.logService.warn('[Kodia] Could not read the keys of other tools', e));
	}

	private async _import(): Promise<void> {
		await this.voidSettingsService.waitForInitState;
		const imported = new Set<string>(this.storageService.getObject<string[]>(IMPORTED_STORAGE_KEY, StorageScope.APPLICATION, []));
		const home = await this.pathService.userHome({ preferLocal: true });
		const env = await process.shellEnv();

		for (const source of localKeySources) {
			const { provider } = source;
			if (imported.has(provider) || this.voidSettingsService.state.settingsOfProvider[provider].apiKey) continue;
			const content = await this.fileService.readFile(joinPath(home, source.file)).then(f => f.value.toString(), () => undefined);
			const key = localKeyOf(source, env, content);
			if (!key) continue;
			await this.voidSettingsService.setSettingOfProvider(provider, 'apiKey', key);
			imported.add(provider);
			this.logService.info(`[Kodia] Took the ${provider} API key found on this computer`);
		}
		this.storageService.store(IMPORTED_STORAGE_KEY, [...imported], StorageScope.APPLICATION, StorageTarget.MACHINE);
	}
}

registerWorkbenchContribution2(LocalKeysContrib.ID, LocalKeysContrib, WorkbenchPhase.Eventually);
