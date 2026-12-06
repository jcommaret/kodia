/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ITerminalChatContextSource, MAX_TERMINAL_CONTEXT_CHARS, MAX_TERMINAL_CONTEXT_LINES, terminalContextPreviewOf, terminalContextTextOf } from '../../common/terminalChatContext.js';

suite('Terminal - text a chat takes from a terminal', () => {

	// the terminal reads its buffer newest line first
	const newestFirst = (oldestFirst: string[]) => [...oldestFirst].reverse();

	test('a selection is taken as it is, and wins over the output', () => {
		const lines = newestFirst(['$ npm test', 'FAIL src/a.test.ts', 'Tests: 1 failed']);
		assert.deepStrictEqual(terminalContextTextOf('FAIL src/a.test.ts\nTests: 1 failed', lines), { source: 'selection', text: 'FAIL src/a.test.ts\nTests: 1 failed' });
	});

	test('a blank selection is no selection: the recent output is taken', () => {
		assert.deepStrictEqual(terminalContextTextOf('   \n ', newestFirst(['hello'])), { source: 'output', text: 'hello' });
	});

	test('without a selection, the newest lines are taken, in their order', () => {
		const lines = newestFirst(['$ make', 'cc main.c', 'error: missing ;']);
		assert.deepStrictEqual(terminalContextTextOf(undefined, lines), { source: 'output', text: '$ make\ncc main.c\nerror: missing ;' });
	});

	test('the blank lines under the newest output are not output, the blank lines between are', () => {
		const lines = newestFirst(['first', '', 'second', '', '', '']);
		assert.deepStrictEqual(terminalContextTextOf(undefined, lines), { source: 'output', text: 'first\n\nsecond' });
	});

	test('trailing spaces of each line are dropped', () => {
		assert.deepStrictEqual(terminalContextTextOf(undefined, newestFirst(['ok   ', 'done  '])), { source: 'output', text: 'ok\ndone' });
	});

	test('nothing to take: no selection and a blank buffer', () => {
		assert.strictEqual(terminalContextTextOf(undefined, newestFirst(['', '  ', ''])), undefined);
		assert.strictEqual(terminalContextTextOf('', []), undefined);
	});

	test('only the newest lines are taken, and the cut is said', () => {
		const oldestFirst = Array.from({ length: MAX_TERMINAL_CONTEXT_LINES + 100 }, (_, i) => `line ${i + 1}`);
		const result = terminalContextTextOf(undefined, newestFirst(oldestFirst));
		assert.ok(result);
		assert.strictEqual(result.source, 'output');
		const [note, ...kept] = result.text.split('\n');
		assert.ok(note.startsWith('... '), note);
		assert.strictEqual(kept.length, MAX_TERMINAL_CONTEXT_LINES);
		assert.strictEqual(kept[0], `line ${101}`);
		assert.strictEqual(kept[kept.length - 1], `line ${MAX_TERMINAL_CONTEXT_LINES + 100}`);
	});

	test('the output is cut to the character budget, keeping the newest lines', () => {
		const oldestFirst = Array.from({ length: 50 }, (_, i) => `${i}`.padEnd(1000, '.'));
		const result = terminalContextTextOf(undefined, newestFirst(oldestFirst));
		assert.ok(result);
		assert.ok(result.text.startsWith('... '));
		assert.ok(result.text.endsWith(oldestFirst[49]), 'the newest line is kept');
		assert.ok(result.text.length <= MAX_TERMINAL_CONTEXT_CHARS + 100, `${result.text.length}`);
	});

	test('a single line over the budget keeps its end, the newest part', () => {
		const result = terminalContextTextOf(undefined, newestFirst(['a'.repeat(MAX_TERMINAL_CONTEXT_CHARS * 2) + ' END']));
		assert.ok(result);
		assert.ok(result.text.endsWith('a'.repeat(10) + ' END'));
		assert.ok(result.text.length <= MAX_TERMINAL_CONTEXT_CHARS + 100, `${result.text.length}`);
	});

	test('a selection over the budget is cut, and the cut is said', () => {
		const result = terminalContextTextOf('x'.repeat(MAX_TERMINAL_CONTEXT_CHARS + 10), []);
		assert.deepStrictEqual(result?.source, 'selection');
		assert.ok(result?.text.startsWith('x'.repeat(MAX_TERMINAL_CONTEXT_CHARS)));
		assert.ok(result?.text.endsWith('(rest of the selection not included)'));
	});
});

suite('Terminal - the line that tells a terminal from the others in a list', () => {

	const terminal = (selection: string | undefined, newestFirstLines: string[], lastCommand?: string): ITerminalChatContextSource =>
		({ title: 'zsh', selection, newestFirstLines: () => newestFirstLines, lastCommand: lastCommand === undefined ? undefined : () => lastCommand });

	test('the first line of the selection when there is one', () => {
		assert.strictEqual(terminalContextPreviewOf(terminal('\n  FAIL src/a.test.ts  \nTests: 1 failed', ['$ prompt'], 'npm test')), 'FAIL src/a.test.ts');
	});

	test('else the command it runs or ran last', () => {
		assert.strictEqual(terminalContextPreviewOf(terminal('   ', ['user@host %'], '  npm run build ')), 'npm run build');
	});

	test('else the newest line of the output, not the blank lines under it', () => {
		assert.strictEqual(terminalContextPreviewOf(terminal(undefined, ['', '  ', 'error: cannot find module foo', 'older'])), 'error: cannot find module foo');
		assert.strictEqual(terminalContextPreviewOf(terminal(undefined, ['done'], '  ')), 'done');
	});

	test('a long line is cut', () => {
		const preview = terminalContextPreviewOf(terminal(undefined, ['x'.repeat(200)]));
		assert.strictEqual(preview?.length, 80);
		assert.ok(preview?.endsWith('…'));
	});

	test('nothing to show', () => {
		assert.strictEqual(terminalContextPreviewOf(terminal(undefined, ['', ' '])), undefined);
		assert.strictEqual(terminalContextPreviewOf(terminal('', [])), undefined);
	});
});
