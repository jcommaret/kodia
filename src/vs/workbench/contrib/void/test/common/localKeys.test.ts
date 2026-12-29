/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { envFileValue, localKeyOf, localKeySources } from '../../common/localKeys.js';

suite('Void - keys of other tools', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	const [claude, codex, vibe] = localKeySources;

	test('reads a .env value, quoted or not', () => {
		assert.strictEqual(envFileValue(`A=1\nMISTRAL_API_KEY='abc'\n`, 'MISTRAL_API_KEY'), 'abc');
		assert.strictEqual(envFileValue('export MISTRAL_API_KEY = abc', 'MISTRAL_API_KEY'), 'abc');
		assert.strictEqual(envFileValue('MISTRAL_API_KEY=\nOTHER=2', 'MISTRAL_API_KEY'), undefined);
	});

	test('takes each tool\'s key, and nothing of a subscription sign-in', () => {
		assert.strictEqual(localKeyOf(claude, {}, '{"env":{"ANTHROPIC_API_KEY":"k1"}}'), 'k1');
		assert.strictEqual(localKeyOf(codex, {}, '{"OPENAI_API_KEY":null,"tokens":{"access_token":"t"}}'), undefined);
		assert.strictEqual(localKeyOf(vibe, {}, 'MISTRAL_API_KEY=k3'), 'k3');
		assert.strictEqual(localKeyOf(claude, {}, 'not json'), undefined);
	});

	test('the environment comes before the file', () => {
		assert.strictEqual(localKeyOf(vibe, { MISTRAL_API_KEY: 'env' }, 'MISTRAL_API_KEY=file'), 'env');
		assert.strictEqual(localKeyOf(vibe, {}, undefined), undefined);
	});
});
