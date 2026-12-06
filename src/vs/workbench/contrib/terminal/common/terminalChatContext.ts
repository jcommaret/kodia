/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

// What a chat takes from a terminal when the terminal is attached to it, with the chat's attach button, a drag of the
// terminal onto the chat input, or the Agents window's Add Context: its selection when there is one, else its recent
// output. Shared by the chat of the editor window and the chat of the Agents window.

/** The most lines of recent output a terminal attachment takes. */
export const MAX_TERMINAL_CONTEXT_LINES = 200;
/** The most characters a terminal attachment takes, selection or output. */
export const MAX_TERMINAL_CONTEXT_CHARS = 20_000;

export type TerminalContextSource = 'selection' | 'output';

/** What a chat needs to know of a terminal to attach it (see terminalChatContextSourceOf for an ITerminalInstance). */
export interface ITerminalChatContextSource {
	readonly title: string;
	/** What is selected in the terminal, if anything. */
	readonly selection: string | undefined;
	/** The lines of the terminal's buffer, the newest first. */
	newestFirstLines(): Iterable<string>;
	/** The command the terminal is running or ran last, when its shell integration knows it. */
	lastCommand?(): string | undefined;
}

export interface ITerminalContextText {
	readonly source: TerminalContextSource;
	readonly text: string;
}

const outputCutNote = '... (earlier output not included)';
const selectionCutNote = '... (rest of the selection not included)';

/**
 * The text a terminal attachment carries. A non-blank selection is taken as it is. Otherwise it is the newest lines of the
 * buffer, which the caller gives newest first (so it can stop reading early); the blank lines under the newest output (the
 * empty prompt, the rest of the screen) are not output. Undefined when there is neither.
 */
export function terminalContextTextOf(selection: string | undefined, newestFirstLines: Iterable<string>): ITerminalContextText | undefined {
	if (selection !== undefined && selection.trim().length > 0) {
		const text = selection.length > MAX_TERMINAL_CONTEXT_CHARS
			? `${selection.slice(0, MAX_TERMINAL_CONTEXT_CHARS)}\n${selectionCutNote}`
			: selection;
		return { source: 'selection', text };
	}

	const lines: string[] = [];
	let chars = 0;
	let cut = false;
	for (const rawLine of newestFirstLines) {
		const line = rawLine.trimEnd();
		if (lines.length === 0 && line.length === 0) {
			continue;
		}
		if (lines.length === MAX_TERMINAL_CONTEXT_LINES) {
			cut = true;
			break;
		}
		if (chars + line.length > MAX_TERMINAL_CONTEXT_CHARS) {
			// a single line over the budget (a minified file, a long progress bar) keeps its end, the newest part
			cut = true;
			if (lines.length === 0) {
				lines.push(line.slice(line.length - MAX_TERMINAL_CONTEXT_CHARS));
			}
			break;
		}
		lines.push(line);
		chars += line.length + 1;
	}
	if (lines.length === 0) {
		return undefined;
	}

	lines.reverse();
	const text = lines.join('\n');
	return { source: 'output', text: cut ? `${outputCutNote}\n${text}` : text };
}

const MAX_PREVIEW_CHARS = 80;

/**
 * One line that tells a terminal from the others in a list of terminals, when they all have the same title: the first
 * line of the selection, else the command it runs or ran last, else its newest line of output (an idle shell has its
 * prompt there, which says little, hence the command first). Undefined when the terminal has nothing to show.
 */
export function terminalContextPreviewOf(terminal: ITerminalChatContextSource): string | undefined {
	let line: string | undefined;
	const selection = terminal.selection;
	if (selection !== undefined && selection.trim().length > 0) {
		line = selection.split('\n').map(l => l.trim()).find(l => l.length > 0);
	} else {
		line = terminal.lastCommand?.()?.trim() || undefined;
		if (line === undefined) {
			for (const rawLine of terminal.newestFirstLines()) {
				const trimmed = rawLine.trim();
				if (trimmed.length > 0) {
					line = trimmed;
					break;
				}
			}
		}
	}
	if (line === undefined) {
		return undefined;
	}
	return line.length > MAX_PREVIEW_CHARS ? `${line.slice(0, MAX_PREVIEW_CHARS - 1)}…` : line;
}
