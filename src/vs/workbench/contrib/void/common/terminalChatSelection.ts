/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { ITerminalChatContextSource, terminalContextTextOf } from '../../terminal/common/terminalChatContext.js';
import { StagingSelectionItem } from './chatThreadServiceTypes.js';

export type TerminalStagingSelection = StagingSelectionItem & { type: 'Terminal' }

/**
 * The chip a terminal becomes in the chat input: it carries the terminal's selection, or its recent output when nothing
 * is selected, as they are now. Undefined when the terminal has nothing to give (no selection and a blank buffer).
 */
export const terminalStagingSelectionOf = (terminal: ITerminalChatContextSource, id: string): TerminalStagingSelection | undefined => {
	const context = terminalContextTextOf(terminal.selection, terminal.newestFirstLines())
	if (!context) return undefined
	return { type: 'Terminal', id, name: terminal.title || 'Terminal', source: context.source, text: context.text }
}

/** The type of a drag of terminal tabs. The terminal view sets "Terminals", and the browser lowercases the types it is given. */
export const TERMINALS_DRAG_TYPE = 'terminals'

/** The terminals of a drag of terminal tabs: the terminal view sets the resource of each, as a JSON list of strings. */
export const terminalResourcesOfDragData = (data: string | undefined): string[] => {
	if (!data) return []
	try {
		const parsed: unknown = JSON.parse(data)
		return Array.isArray(parsed) ? parsed.filter((resource): resource is string => typeof resource === 'string') : []
	} catch {
		return []
	}
}
