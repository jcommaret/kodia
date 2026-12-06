/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { localize } from '../../../../../nls.js';
import { ITerminalChatContextSource, terminalContextTextOf, TerminalContextSource } from '../../../terminal/common/terminalChatContext.js';
import { createTerminalOutputVariableEntry, ITerminalOutputVariableEntry } from './chatVariableEntries.js';

/** The label of a terminal attachment, in its chip and for the model: which terminal, and what was taken of it. */
export function terminalOutputAttachmentName(title: string, source: TerminalContextSource): string {
	if (!title) {
		return source === 'selection' ? localize('chat.terminalAttachment.untitledSelection', "Terminal selection") : localize('chat.terminalAttachment.untitled', "Terminal");
	}
	return source === 'selection'
		? localize('chat.terminalAttachment.selection', "Terminal selection: {0}", title)
		: localize('chat.terminalAttachment.output', "Terminal: {0}", title);
}

/**
 * The attachment a terminal becomes: its selection, or its recent output when nothing is selected, as they are now. Undefined
 * when the terminal has nothing to give (no selection and a blank buffer).
 */
export function terminalOutputAttachmentOf(terminal: ITerminalChatContextSource): ITerminalOutputVariableEntry | undefined {
	const context = terminalContextTextOf(terminal.selection, terminal.newestFirstLines());
	if (!context) {
		return undefined;
	}
	return createTerminalOutputVariableEntry({
		name: terminalOutputAttachmentName(terminal.title, context.source),
		source: context.source,
		text: context.text,
	});
}

// A terminal attachment as the agent host keeps it: a simple attachment whose model representation is the text, so every agent
// reads it, and whose display kind and metadata let the Agents window show the chip again when the session is reopened.

export const TerminalOutputAttachmentDisplayKind = 'terminal-output';

const terminalOutputSourceMetaKey = 'terminalOutputSource';

/** The metadata the entry is kept with: its own, and which text it carries. */
export function toTerminalOutputAttachmentMeta(entry: ITerminalOutputVariableEntry): Record<string, unknown> {
	return { ...entry._meta, [terminalOutputSourceMetaKey]: entry.source };
}

/** The entry of a terminal attachment the agent host kept: the reverse of what is sent (see toTerminalOutputAttachmentMeta). */
export function restoreTerminalOutputVariableEntry(label: string, modelRepresentation: string, meta: Record<string, unknown> | undefined): ITerminalOutputVariableEntry {
	const source = meta?.[terminalOutputSourceMetaKey] === 'selection' ? 'selection' : 'output';
	return { ...createTerminalOutputVariableEntry({ name: label, source, text: modelRepresentation }), ...(meta ? { _meta: meta } : {}) };
}
