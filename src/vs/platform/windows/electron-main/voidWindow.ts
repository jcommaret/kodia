/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { createRequire } from 'module';
import { FileAccess } from '../../../base/common/network.js';
import { join } from '../../../base/common/path.js';
import { URI } from '../../../base/common/uri.js';
import { Promises } from '../../../base/node/pfs.js';
import { IVoidHostSettings } from '../../native/common/native.js';

// Kodia: the Void app's window is the Agents window wherever Void is there; VS Code's own (vs/sessions) opens only without it,
// and is left out of the macOS package (build/gulpfile.vscode.ts).

interface IVoidMain {
	openWindow(): Promise<void>;
	applySettings(settings: IVoidHostSettings): Promise<void>;
}

let settings: IVoidHostSettings | undefined;
let loaded: IVoidMain | undefined;

/** `KODIA_VOID_APP`, else the one packaged with Kodia (build/void/package.sh), else built from source (build/void/build.sh). */
export async function findVoidApp(appRoot: string): Promise<string | undefined> {
	const candidates = [process.env['KODIA_VOID_APP'], join(appRoot, 'void', 'apps', 'desktop'), join(appRoot, '.build', 'void', 'apps', 'desktop')];
	for (const candidate of candidates) {
		if (candidate && await Promises.exists(join(candidate, 'dist', 'main', 'main.js'))) {
			return candidate;
		}
	}
	return undefined;
}

export async function setVoidSettings(next: IVoidHostSettings): Promise<void> {
	settings = next;
	await loaded?.applySettings(next);
}

export async function openVoidWindow(voidApp: string, addValidFileRoot: (root: string) => void, showEditor: () => void): Promise<void> {
	addValidFileRoot(join(voidApp, 'dist', 'renderer'));
	(globalThis as { voidHost?: { pageUrl: (file: string) => string; packaged: boolean; showEditor: () => void } }).voidHost = {
		showEditor,
		// Kodia lays Void out as a checkout, packaged or not: that is where Void must look for its files
		packaged: false,
		pageUrl: file => FileAccess.uriToBrowserUri(URI.file(file)).toString(true)
	};
	// Kodia's main process has a global AMD `define`, which would have Void's UMD dependencies (tslib) export nothing to
	// `require`: hidden while Void loads.
	const amd = globalThis as { define?: unknown };
	const define = amd.define;
	amd.define = undefined;
	let voidMain: IVoidMain;
	try {
		voidMain = createRequire(import.meta.url)(join(voidApp, 'dist', 'main', 'main.js'));
	} finally {
		amd.define = define;
	}
	await voidMain.openWindow();
	loaded = voidMain;
	if (settings) {
		await voidMain.applySettings(settings);
	}
}
