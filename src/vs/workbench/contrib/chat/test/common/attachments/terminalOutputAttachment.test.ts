/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../../base/test/common/utils.js';
import { ITerminalChatContextSource } from '../../../../terminal/common/terminalChatContext.js';
import { isTerminalOutputVariableEntry } from '../../../common/attachments/chatVariableEntries.js';
import { restoreTerminalOutputVariableEntry, TerminalOutputAttachmentDisplayKind, terminalOutputAttachmentName, terminalOutputAttachmentOf, toTerminalOutputAttachmentMeta } from '../../../common/attachments/terminalOutputAttachment.js';

suite('Chat - terminal output attachment', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	// a terminal as the chat reads it; its buffer is given oldest line first, and read newest first
	const terminal = (title: string, buffer: string[], selection?: string): ITerminalChatContextSource => ({
		title,
		selection,
		newestFirstLines: () => [...buffer].reverse(),
	});

	test('a terminal becomes an attachment carrying its recent output', () => {
		const attachment = terminalOutputAttachmentOf(terminal('zsh', ['$ ls', 'a.txt', 'b.txt', '']));
		assert.ok(attachment);
		assert.ok(isTerminalOutputVariableEntry(attachment));
		assert.strictEqual(attachment.name, 'Terminal: zsh');
		assert.strictEqual(attachment.source, 'output');
		assert.strictEqual(attachment.value, '$ ls\na.txt\nb.txt');
		assert.ok(attachment.id.startsWith('terminalOutput:'));
	});

	test('its selection is what it carries when it has one', () => {
		const attachment = terminalOutputAttachmentOf(terminal('zsh', ['$ ls', 'a.txt', 'b.txt'], 'b.txt'));
		assert.ok(attachment);
		assert.strictEqual(attachment.name, 'Terminal selection: zsh');
		assert.strictEqual(attachment.source, 'selection');
		assert.strictEqual(attachment.value, 'b.txt');
	});

	test('a terminal with nothing selected and nothing written gives no attachment', () => {
		assert.strictEqual(terminalOutputAttachmentOf(terminal('zsh', ['', ''])), undefined);
	});

	test('each attachment has an id of its own, so the same terminal can be attached twice and each removed alone', () => {
		const ids = new Set([1, 2, 3].map(() => terminalOutputAttachmentOf(terminal('zsh', ['x']))?.id));
		assert.strictEqual(ids.size, 3);
	});

	test('a terminal without a title is still named', () => {
		assert.strictEqual(terminalOutputAttachmentOf(terminal('', ['x']))?.name, 'Terminal');
		assert.strictEqual(terminalOutputAttachmentOf(terminal('', ['x'], 'sel'))?.name, 'Terminal selection');
		assert.strictEqual(terminalOutputAttachmentName('zsh', 'output'), 'Terminal: zsh');
	});

	suite('as the agent host keeps it', () => {

		test('is restored with what it was: its text, its label and whether it was the selection', () => {
			for (const terminalSource of [terminal('zsh', ['out']), terminal('zsh', ['out'], 'sel')]) {
				const sent = terminalOutputAttachmentOf(terminalSource);
				assert.ok(sent);

				const restored = restoreTerminalOutputVariableEntry(sent.name, sent.value, toTerminalOutputAttachmentMeta(sent));
				assert.strictEqual(restored.kind, 'terminalOutput');
				assert.strictEqual(restored.name, sent.name);
				assert.strictEqual(restored.value, sent.value);
				assert.strictEqual(restored.source, sent.source);
			}
		});

		test('is restored as output when the host kept no metadata', () => {
			assert.strictEqual(restoreTerminalOutputVariableEntry('Terminal: zsh', 'out', undefined).source, 'output');
		});

		test('keeps the metadata it had, next to its own', () => {
			const sent = { ...terminalOutputAttachmentOf(terminal('zsh', ['out']))!, _meta: { from: 'somewhere' } };
			assert.deepStrictEqual(toTerminalOutputAttachmentMeta(sent), { from: 'somewhere', terminalOutputSource: 'output' });
		});

		test('has a display kind of its own', () => {
			assert.strictEqual(TerminalOutputAttachmentDisplayKind, 'terminal-output');
		});
	});
});
