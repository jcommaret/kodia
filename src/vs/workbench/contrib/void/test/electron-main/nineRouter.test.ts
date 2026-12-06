/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { localNineRouterPort, mergedPath, nineRouterArgs, nineRouterCliToken, nineRouterDataDir, nineRouterKeyNamed, nineRouterTokenFiles } from '../../electron-main/nineRouter.js';

suite('Kodia - 9router on this computer', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('its data folder, as its command and server find it', () => {
		assert.strictEqual(nineRouterDataDir({}, 'darwin', '/Users/me'), '/Users/me/.9router');
		assert.strictEqual(nineRouterDataDir({}, 'linux', '/home/me'), '/home/me/.9router');
		assert.strictEqual(nineRouterDataDir({ APPDATA: 'C:\\Users\\me\\AppData\\Roaming' }, 'win32', 'C:\\Users\\me'), 'C:\\Users\\me\\AppData\\Roaming\\9router');
		assert.strictEqual(nineRouterDataDir({ DATA_DIR: '/srv/9router' }, 'darwin', '/Users/me'), '/srv/9router');
		assert.deepStrictEqual(nineRouterTokenFiles('/Users/me/.9router', 'darwin'), { machineId: '/Users/me/.9router/machine-id', cliSecret: '/Users/me/.9router/auth/cli-secret' });
	});

	test('the token its server takes from a command on the same computer', () => {
		// sha256("machine-1" + "9r-cli-auth" + "secret-1"), first 16 hex characters
		assert.strictEqual(nineRouterCliToken('machine-1', 'secret-1'), '209feb24c47db8a8');
		// the files end with a new line or not
		assert.strictEqual(nineRouterCliToken('machine-1\n', ' secret-1\n'), '209feb24c47db8a8');
	});

	test('only a 9router on this computer gets the token', () => {
		assert.strictEqual(localNineRouterPort('http://127.0.0.1:20128/v1'), 20128);
		assert.strictEqual(localNineRouterPort('http://localhost:3000/v1'), 3000);
		assert.strictEqual(localNineRouterPort('http://[::1]:20128/v1'), 20128);
		assert.strictEqual(localNineRouterPort('http://localhost/v1'), 80);
		assert.strictEqual(localNineRouterPort('http://192.168.1.20:20128/v1'), undefined);
		assert.strictEqual(localNineRouterPort('https://router.example.com/v1'), undefined);
		assert.strictEqual(localNineRouterPort('https://localhost:20128/v1'), undefined);
		assert.strictEqual(localNineRouterPort('not a url'), undefined);
	});

	test('Kodia\'s key in the list of its keys', () => {
		const keys = { keys: [{ name: 'cli-mac', key: 'sk-cli', isActive: true }, { name: 'kodia', key: 'sk-old', isActive: false }, { name: 'kodia', key: 'sk-kodia', isActive: true }] };
		assert.strictEqual(nineRouterKeyNamed(keys, 'kodia'), 'sk-kodia');
		assert.strictEqual(nineRouterKeyNamed({ keys: [{ name: 'kodia', key: 'sk-kodia' }] }, 'kodia'), 'sk-kodia');
		assert.strictEqual(nineRouterKeyNamed({ keys: [{ name: 'other', key: 'sk-other' }] }, 'kodia'), undefined);
		assert.strictEqual(nineRouterKeyNamed({ keys: [{ name: 'kodia', key: '' }] }, 'kodia'), undefined);
		assert.strictEqual(nineRouterKeyNamed({ error: 'Unauthorized' }, 'kodia'), undefined);
		assert.strictEqual(nineRouterKeyNamed(undefined, 'kodia'), undefined);
	});

	test('it is started for this computer only, without a browser', () => {
		assert.deepStrictEqual(nineRouterArgs(20128), ['--host', '127.0.0.1', '--port', '20128', '--no-browser', '--skip-update']);
	});

	test('it is looked for on the PATH of the shell, then of Kodia', () => {
		assert.strictEqual(mergedPath(['/opt/homebrew/bin:/usr/bin', '/usr/bin:/bin:/scratch/bin'], ':'), '/opt/homebrew/bin:/usr/bin:/bin:/scratch/bin');
		assert.strictEqual(mergedPath([undefined, '/usr/bin:/bin'], ':'), '/usr/bin:/bin');
		assert.strictEqual(mergedPath(['', '/usr/bin::/bin'], ':'), '/usr/bin:/bin');
	});
});
