/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

// Kodia: what 9router's own command does to reach its server on the same computer (cli/src/cli/api/client.js and
// src/shared/utils/machineId.js of https://github.com/decolua/9router): it sends a token made of the machine id and a
// secret that the server keeps in its data folder.

import { createHash } from 'crypto';
import * as path from '../../../../base/common/path.js';

export const NINE_ROUTER_CLI_TOKEN_HEADER = 'x-9r-cli-token';
const CLI_TOKEN_SALT = '9r-cli-auth';

/** 9router's data folder: DATA_DIR, else %APPDATA%\9router on Windows and ~/.9router elsewhere. */
export const nineRouterDataDir = (env: Readonly<Record<string, string | undefined>>, platform: string, homedir: string): string => {
	if (env.DATA_DIR) {
		return env.DATA_DIR;
	}
	if (platform === 'win32') {
		return path.win32.join(env.APPDATA || path.win32.join(homedir, 'AppData', 'Roaming'), '9router');
	}
	return path.posix.join(homedir, '.9router');
};

/** The files the token is made of, in the data folder: the server writes them the first time it checks a token. */
export const nineRouterTokenFiles = (dataDir: string, platform: string) => {
	const join = platform === 'win32' ? path.win32.join : path.posix.join;
	return { machineId: join(dataDir, 'machine-id'), cliSecret: join(dataDir, 'auth', 'cli-secret') };
};

/** The token 9router's server takes from a command on the same computer. */
export const nineRouterCliToken = (machineId: string, cliSecret: string): string =>
	createHash('sha256').update(machineId.trim() + CLI_TOKEN_SALT + cliSecret.trim()).digest('hex').substring(0, 16);

/** The port of a 9router endpoint on this computer, or undefined when it's elsewhere (Kodia doesn't send it the token). */
export const localNineRouterPort = (endpoint: string): number | undefined => {
	let url: URL;
	try {
		url = new URL(endpoint);
	} catch {
		return undefined;
	}
	const host = url.hostname.replace(/^\[|\]$/g, '');
	if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '::1'].includes(host)) {
		return undefined;
	}
	return url.port ? Number(url.port) : 80;
};

/** The active key with this name in 9router's GET /api/keys answer (`{ keys: [{ name, key, isActive }] }`). */
export const nineRouterKeyNamed = (response: unknown, name: string): string | undefined => {
	const keys = (response as { keys?: unknown } | null | undefined)?.keys;
	if (!Array.isArray(keys)) {
		return undefined;
	}
	for (const k of keys as { name?: unknown; key?: unknown; isActive?: unknown }[]) {
		if (k?.name === name && k.isActive !== false && typeof k.key === 'string' && k.key) {
			return k.key;
		}
	}
	return undefined;
};

/** The arguments that start 9router for this computer only (it listens on every interface by default), with no browser. */
export const nineRouterArgs = (port: number): string[] => ['--host', '127.0.0.1', '--port', String(port), '--no-browser', '--skip-update'];

/** The PATH to look for 9router in: the user's shell's (Kodia started from the Dock has a short one), then Kodia's. */
export const mergedPath = (paths: readonly (string | undefined)[], delimiter: string): string =>
	[...new Set(paths.flatMap(p => p ? p.split(delimiter) : []).filter(dir => !!dir))].join(delimiter);
