/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from '../../../../base/common/path.js';
import { isWindows } from '../../../../base/common/platform.js';
import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
import { IEnvironmentMainService } from '../../../../platform/environment/electron-main/environmentMainService.js';
import { ILogService } from '../../../../platform/log/common/log.js';
import { getResolvedShellEnv } from '../../../../platform/shell/node/shellEnv.js';
import { INineRouterMainService, NINE_ROUTER_KEY_NAME, NineRouterEnsureResult } from '../common/nineRouterTypes.js';
import { localNineRouterPort, mergedPath, NINE_ROUTER_CLI_TOKEN_HEADER, nineRouterArgs, nineRouterCliToken, nineRouterDataDir, nineRouterKeyNamed, nineRouterTokenFiles } from './nineRouter.js';

const START_TIMEOUT_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export class NineRouterMainService implements INineRouterMainService {
	readonly _serviceBrand: undefined;

	// the windows ask at once when Kodia starts: they share the start of a 9router
	private readonly _ensuring = new Map<string, Promise<NineRouterEnsureResult>>();

	constructor(
		@IConfigurationService private readonly _configurationService: IConfigurationService,
		@ILogService private readonly _logService: ILogService,
		@IEnvironmentMainService private readonly _environmentMainService: IEnvironmentMainService,
	) { }

	ensureReady({ endpoint, getKey }: { endpoint: string; getKey: boolean }): Promise<NineRouterEnsureResult> {
		const id = `${endpoint}\n${getKey}`;
		let ensuring = this._ensuring.get(id);
		if (!ensuring) {
			ensuring = this._ensureReady(endpoint, getKey).finally(() => this._ensuring.delete(id));
			this._ensuring.set(id, ensuring);
		}
		return ensuring;
	}

	private async _ensureReady(endpoint: string, getKey: boolean): Promise<NineRouterEnsureResult> {
		const port = localNineRouterPort(endpoint);
		if (port === undefined) {
			return { ok: false, reason: 'not-local', errorMessage: `Kodia starts 9router and gets its API key only on this computer: give the API key of the 9router at ${endpoint}.` };
		}
		const origin = new URL(endpoint).origin;
		const env = await this._env();

		let action: 'already-running' | 'started' = 'already-running';
		if (!await this._isUp(origin)) {
			const command = await this._which('9router', env);
			if (!command) {
				return { ok: false, reason: 'not-installed', errorMessage: 'It isn\'t installed: 9router is an npm package, to install in a terminal with `npm install -g 9router` (it needs Node.js). Then restart Kodia.' };
			}
			this._logService.info(`[Kodia] Starting 9router: ${command} ${nineRouterArgs(port).join(' ')}`);
			// with no terminal, 9router runs in the background with an icon in the menu bar, from where the user quits it
			const child = spawn(command, nineRouterArgs(port), { detached: true, stdio: 'ignore', env, windowsHide: true, shell: isWindows });
			child.on('error', e => this._logService.warn('[Kodia] 9router could not start', e));
			child.unref();
			action = 'started';
			const deadline = Date.now() + START_TIMEOUT_MS;
			while (!await this._isUp(origin)) {
				if (Date.now() > deadline) {
					return { ok: false, reason: 'server-timeout', errorMessage: `9router didn't answer at ${origin} within a minute: run \`9router\` in a terminal to see why.` };
				}
				await sleep(1000);
			}
		}

		if (!getKey) {
			return { ok: true, apiKey: undefined, action };
		}
		const apiKey = await this._kodiaKey(origin, env);
		if (!apiKey) {
			return { ok: false, reason: 'no-key', errorMessage: `Kodia couldn't get an API key from 9router: create one on its dashboard (${origin}/dashboard) and paste it in Kodia's settings.` };
		}
		return { ok: true, apiKey, action };
	}

	// the environment of the user's shell, which has the PATH 9router was installed in (with npm, nvm, Homebrew...)
	private async _env(): Promise<Record<string, string | undefined>> {
		let shellEnv: Record<string, string | undefined> = {};
		try {
			shellEnv = await getResolvedShellEnv(this._configurationService, this._logService, this._environmentMainService.args, process.env);
		} catch (e) {
			this._logService.info('[Kodia] Could not resolve the shell environment for 9router', e);
		}
		return { ...process.env, ...shellEnv, PATH: mergedPath([shellEnv.PATH, process.env.PATH], path.delimiter) };
	}

	private async _which(command: string, env: Record<string, string | undefined>): Promise<string | undefined> {
		const names = isWindows ? [`${command}.cmd`, `${command}.exe`] : [command];
		for (const dir of (env.PATH ?? '').split(path.delimiter)) {
			for (const name of names) {
				const candidate = path.join(dir, name);
				try {
					await fs.promises.access(candidate, fs.constants.X_OK);
					return candidate;
				} catch {
					// not there
				}
			}
		}
		return undefined;
	}

	// 9router answers, with any status: /v1 may want a key
	private async _isUp(origin: string): Promise<boolean> {
		try {
			await fetch(`${origin}/v1/models`, { signal: AbortSignal.timeout(2_500) });
			return true;
		} catch {
			return false;
		}
	}

	private async _cliToken(dataDir: string): Promise<string | undefined> {
		const files = nineRouterTokenFiles(dataDir, process.platform);
		try {
			const [machineId, cliSecret] = await Promise.all([fs.promises.readFile(files.machineId, 'utf8'), fs.promises.readFile(files.cliSecret, 'utf8')]);
			return machineId.trim() && cliSecret.trim() ? nineRouterCliToken(machineId, cliSecret) : undefined;
		} catch {
			return undefined;
		}
	}

	private async _json(url: string, init: RequestInit): Promise<{ status: number; body: unknown }> {
		const response = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
		let body: unknown;
		try {
			body = await response.json();
		} catch {
			body = undefined;
		}
		return { status: response.status, body };
	}

	// the key named "kodia", created the first time
	private async _kodiaKey(origin: string, env: Record<string, string | undefined>): Promise<string | undefined> {
		const dataDir = nineRouterDataDir(env, process.platform, os.homedir());
		try {
			let token = await this._cliToken(dataDir);
			if (!token) {
				// a 9router that never checked a token hasn't written its files yet: checking one writes them
				await this._json(`${origin}/api/keys`, { headers: { [NINE_ROUTER_CLI_TOKEN_HEADER]: 'kodia' } });
				token = await this._cliToken(dataDir);
			}
			if (!token) {
				this._logService.info(`[Kodia] No 9router token files in ${dataDir}`);
				return undefined;
			}
			const headers = { [NINE_ROUTER_CLI_TOKEN_HEADER]: token, 'Content-Type': 'application/json' };
			const list = await this._json(`${origin}/api/keys`, { headers });
			if (list.status !== 200) {
				this._logService.info(`[Kodia] 9router refused to list its API keys (${list.status})`);
				return undefined;
			}
			const existing = nineRouterKeyNamed(list.body, NINE_ROUTER_KEY_NAME);
			if (existing) {
				return existing;
			}
			const created = await this._json(`${origin}/api/keys`, { method: 'POST', headers, body: JSON.stringify({ name: NINE_ROUTER_KEY_NAME }) });
			const key = (created.body as { key?: unknown } | undefined)?.key;
			return typeof key === 'string' && key ? key : undefined;
		} catch (e) {
			this._logService.info('[Kodia] Could not get an API key from 9router', e);
			return undefined;
		}
	}
}
