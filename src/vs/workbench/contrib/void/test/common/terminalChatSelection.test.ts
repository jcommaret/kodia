/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { ITerminalChatContextSource } from '../../../terminal/common/terminalChatContext.js';
import { chat_userMessageContent } from '../../common/prompt/prompts.js';
import { TERMINALS_DRAG_TYPE, terminalResourcesOfDragData, terminalStagingSelectionOf } from '../../common/terminalChatSelection.js';
import { IFileService } from '../../../../../platform/files/common/files.js';
import { IDirectoryStrService } from '../../common/directoryStrService.js';

suite('Kodia - attaching terminals to the chat', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	// a terminal as the chat reads it; its buffer is given oldest line first, and read newest first
	const terminal = (title: string, buffer: string[], selection?: string): ITerminalChatContextSource => ({
		title,
		selection,
		newestFirstLines: () => [...buffer].reverse(),
	});

	suite('the chip a terminal becomes', () => {

		test('carries the recent output of a terminal with no selection', () => {
			const chip = terminalStagingSelectionOf(terminal('zsh', ['$ npm test', 'FAIL a.test.ts', '', '']), 'id-1');
			assert.deepStrictEqual(chip, { type: 'Terminal', id: 'id-1', name: 'zsh', source: 'output', text: '$ npm test\nFAIL a.test.ts' });
		});

		test('carries the selection instead, when there is one', () => {
			const chip = terminalStagingSelectionOf(terminal('zsh', ['$ npm test', 'FAIL a.test.ts'], 'FAIL a.test.ts'), 'id-2');
			assert.deepStrictEqual(chip, { type: 'Terminal', id: 'id-2', name: 'zsh', source: 'selection', text: 'FAIL a.test.ts' });
		});

		test('has no chip for a terminal that has nothing to give', () => {
			assert.strictEqual(terminalStagingSelectionOf(terminal('zsh', ['', '   ']), 'id-3'), undefined);
		});

		test('is named Terminal when the terminal has no title', () => {
			assert.strictEqual(terminalStagingSelectionOf(terminal('', ['ls']), 'id-4')?.name, 'Terminal');
		});

		test('is what the model is sent: the text is in the message with the terminal named', async () => {
			const chip = terminalStagingSelectionOf(terminal('zsh', ['$ make', 'error: missing ;']), 'id-5');
			assert.ok(chip);
			const services = { directoryStrService: {} as IDirectoryStrService, fileService: {} as IFileService };
			const content = await chat_userMessageContent('Fix it', [chip], services);
			assert.ok(content.includes('zsh (terminal recent output):\n```\n$ make\nerror: missing ;\n```'), content);
		});
	});

	suite('a drag of terminal tabs', () => {

		test('is told by the type the browser gives the data the terminal view sets as "Terminals"', () => {
			assert.strictEqual(TERMINALS_DRAG_TYPE, 'Terminals'.toLowerCase());
		});

		test('gives the resources of its terminals', () => {
			assert.deepStrictEqual(terminalResourcesOfDragData('["vscode-terminal:/1","vscode-terminal:/2"]'), ['vscode-terminal:/1', 'vscode-terminal:/2']);
		});

		test('gives none for data that is missing, not JSON, or not a list of strings', () => {
			assert.deepStrictEqual(terminalResourcesOfDragData(undefined), []);
			assert.deepStrictEqual(terminalResourcesOfDragData(''), []);
			assert.deepStrictEqual(terminalResourcesOfDragData('not json'), []);
			assert.deepStrictEqual(terminalResourcesOfDragData('{"a":1}'), []);
			assert.deepStrictEqual(terminalResourcesOfDragData('["vscode-terminal:/1", 2, null]'), ['vscode-terminal:/1']);
		});
	});
});
