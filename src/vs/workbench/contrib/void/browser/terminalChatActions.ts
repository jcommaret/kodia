/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { URI } from '../../../../base/common/uri.js';
import { generateUuid } from '../../../../base/common/uuid.js';
import { ServicesAccessor } from '../../../../editor/browser/editorExtensions.js';
import { localize, localize2 } from '../../../../nls.js';
import { Action2, registerAction2 } from '../../../../platform/actions/common/actions.js';
import { INotificationService } from '../../../../platform/notification/common/notification.js';
import { IQuickInputService, IQuickPickItem } from '../../../../platform/quickinput/common/quickInput.js';
import { IViewsService } from '../../../services/views/common/viewsService.js';
import { ITerminalInstance, ITerminalService } from '../../terminal/browser/terminal.js';
import { terminalChatContextSourceOf } from '../../terminal/browser/terminalChatContextSource.js';
import { terminalContextPreviewOf } from '../../terminal/common/terminalChatContext.js';
import { terminalStagingSelectionOf } from '../common/terminalChatSelection.js';
import { VOID_ATTACH_TERMINAL_ACTION_ID } from './actionIDs.js';
import { IChatThreadService } from './chatThreadService.js';
import { VOID_VIEW_CONTAINER_ID } from './sidebarPane.js';

// Attaching terminals to the chat message being written, from the terminal button of the chat input (which asks which
// terminals) and from a drop of terminal tabs onto it (which gives them).

interface ITerminalPickItem extends IQuickPickItem {
	readonly instance: ITerminalInstance;
}

registerAction2(class extends Action2 {
	constructor() {
		super({
			id: VOID_ATTACH_TERMINAL_ACTION_ID,
			f1: true,
			title: localize2('voidAttachTerminal', 'Kodia: Attach Terminal to Chat'),
		});
	}

	// `resources`: the terminals to attach (the resource of each, as a string), when they are already chosen
	async run(accessor: ServicesAccessor, resources?: string[]): Promise<void> {
		const terminalService = accessor.get(ITerminalService)
		const chatThreadService = accessor.get(IChatThreadService)
		const notificationService = accessor.get(INotificationService)
		const quickInputService = accessor.get(IQuickInputService)
		const viewsService = accessor.get(IViewsService)

		let instances: ITerminalInstance[]
		if (resources) {
			instances = resources.flatMap(resource => terminalService.getInstanceFromResource(URI.parse(resource)) ?? [])
		}
		else {
			const open = terminalService.instances.filter(instance => !instance.isDisposed)
			if (open.length === 0) {
				notificationService.info(localize('voidNoTerminal', 'There is no terminal to attach: open one first.'))
				return
			}
			// the one terminal there is needs no choosing
			const picked = open.length === 1 ? open : (await quickInputService.pick<ITerminalPickItem>(
				open.map(instance => {
					const source = terminalChatContextSourceOf(instance)
					return {
						label: `$(terminal) ${instance.title}`,
						description: instance.selection ? localize('voidTerminalSelection', 'selection') : localize('voidTerminalOutput', 'recent output'),
						// terminals often share their title: what is in them tells them apart
						detail: terminalContextPreviewOf(source),
						instance,
					}
				}),
				{ canPickMany: true, placeHolder: localize('voidPickTerminals', 'Pick the terminals to attach to the chat') },
			))?.map(item => item.instance)
			if (!picked?.length) return
			instances = picked
		}

		if (!viewsService.isViewContainerVisible(VOID_VIEW_CONTAINER_ID)) {
			await viewsService.openViewContainer(VOID_VIEW_CONTAINER_ID)
		}
		for (const instance of instances) {
			const selection = terminalStagingSelectionOf(terminalChatContextSourceOf(instance), generateUuid())
			if (selection) chatThreadService.addNewStagingSelection(selection)
			else notificationService.warn(localize('voidTerminalEmpty', '{0} has no output to attach.', instance.title))
		}
	}
});
