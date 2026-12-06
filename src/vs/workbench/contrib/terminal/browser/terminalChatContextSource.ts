/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { TerminalCapability } from '../../../../platform/terminal/common/capabilities/capabilities.js';
import { ITerminalChatContextSource } from '../common/terminalChatContext.js';
import { ITerminalInstance } from './terminal.js';

/**
 * A terminal instance as the chats read it to attach it: its title, its selection and its buffer, newest line first. Each
 * is read when asked, so a list of terminals that is kept open reads them as they are when one is picked.
 */
export function terminalChatContextSourceOf(instance: ITerminalInstance): ITerminalChatContextSource {
	return {
		get title() { return instance.title; },
		get selection() { return instance.selection; },
		newestFirstLines: () => instance.xterm?.getBufferReverseIterator() ?? [],
		lastCommand: () => {
			const commands = instance.capabilities.get(TerminalCapability.CommandDetection);
			return commands?.executingCommand ?? commands?.commands.at(-1)?.command;
		},
	};
}
