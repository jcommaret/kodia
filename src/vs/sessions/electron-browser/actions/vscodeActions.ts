/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Codicon } from '../../../base/common/codicons.js';
import { getWindowId } from '../../../base/browser/dom.js';
import { mainWindow } from '../../../base/browser/window.js';
import { isEqual } from '../../../base/common/resources.js';
import { URI } from '../../../base/common/uri.js';
import { Schemas } from '../../../base/common/network.js';
import { ServicesAccessor } from '../../../editor/browser/editorExtensions.js';
import { EditorContextKeys } from '../../../editor/common/editorContextKeys.js';
import { localize2 } from '../../../nls.js';
import { Action2 } from '../../../platform/actions/common/actions.js';
import { IRemoteAgentHostService } from '../../../platform/agentHost/common/remoteAgentHostService.js';
import { KeyCode, KeyMod } from '../../../base/common/keyCodes.js';
import { ContextKeyExpr } from '../../../platform/contextkey/common/contextkey.js';
import { IsLinuxContext } from '../../../platform/contextkey/common/contextkeys.js';
import { KeybindingWeight } from '../../../platform/keybinding/common/keybindingsRegistry.js';
import { ITelemetryService } from '../../../platform/telemetry/common/telemetry.js';
import { EditorAreaFocusContext, IsAuxiliaryWindowContext } from '../../../workbench/common/contextkeys.js';
import { IsPhoneLayoutContext, SessionsWelcomeVisibleContext } from '../../common/contextkeys.js';
import { logSessionsInteraction } from '../../common/sessionsTelemetry.js';
import { Menus } from '../../browser/menus.js';
import { ISessionsService } from '../../services/sessions/browser/sessionsService.js';
import { ISessionsProvidersService } from '../../services/sessions/browser/sessionsProvidersService.js';
import { IWorkbenchContribution } from '../../../workbench/common/contributions.js';
import { OpenInVSCodeTitleBarWidget } from '../../browser/widget/openInVSCodeWidget.js';
import { IActionViewItemService } from '../../../platform/actions/browser/actionViewItemService.js';
import { IInstantiationService } from '../../../platform/instantiation/common/instantiation.js';
import { Disposable } from '../../../base/common/lifecycle.js';
import { resolveRemoteFolderUri } from '../../browser/openInVSCodeUtils.js';
import { INativeHostService } from '../../../platform/native/common/native.js';
import { IFolderToOpen, IOpenedMainWindow } from '../../../platform/window/common/window.js';
import { ILabelService, Verbosity } from '../../../platform/label/common/label.js';
import { isSingleFolderWorkspaceIdentifier } from '../../../platform/workspace/common/workspace.js';
import { OPEN_VSCODE_WINDOW_COMMAND_ID, RETURN_TO_VSCODE_EDITOR_COMMAND_ID, SHOULD_SHOW_RETURN_TO_VSCODE_EDITOR_COMMAND_ID } from '../../common/sessionCommands.js';
import { IActiveSession } from '../../services/sessions/common/sessionsManagement.js';
import { CommandsRegistry } from '../../../platform/commands/common/commands.js';
import { IKodiaWindowsService } from '../../../platform/windows/common/kodiaWindows.js';

export class OpenSessionInVSCodeAction extends Action2 {
	static readonly ID = 'agents.openSessionInVSCode';

	constructor() {
		super({
			id: OpenSessionInVSCodeAction.ID,
			title: localize2('openInVSCode', 'Open in Editor'),
			icon: Codicon.vscodeInsiders,
			precondition: ContextKeyExpr.and(IsAuxiliaryWindowContext.toNegated(), SessionsWelcomeVisibleContext.toNegated()),
			menu: [{
				id: Menus.TitleBarCenterRight,
				group: 'navigation',
				order: 7,
				when: ContextKeyExpr.and(IsAuxiliaryWindowContext.toNegated(), SessionsWelcomeVisibleContext.toNegated(), IsPhoneLayoutContext.negate()),
			}]
		});
	}

	override async run(accessor: ServicesAccessor): Promise<void> {
		const telemetryService = accessor.get(ITelemetryService);
		logSessionsInteraction(telemetryService, 'openInVSCode');

		const sessionsService = accessor.get(ISessionsService);
		const instantiationService = accessor.get(IInstantiationService);

		return instantiationService.invokeFunction(openSessionInVSCode, sessionsService.activeSession.get());
	}
}

export async function openSessionInVSCode(accessor: ServicesAccessor, session: IActiveSession | undefined): Promise<void> {
	const nativeHostService = accessor.get(INativeHostService);
	const sessionsProvidersService = accessor.get(ISessionsProvidersService);
	const remoteAgentHostService = accessor.get(IRemoteAgentHostService);
	const labelService = accessor.get(ILabelService);

	const folders = session?.activeChat.get().workspace.get()?.folders;
	if (!session || !folders?.length) {
		return nativeHostService.openWindow();
	}

	const foldersToOpen: IFolderToOpen[] = [];
	for (const folder of folders) {
		const folderUri = resolveRemoteFolderUri(folder.workingDirectory, session.providerId, sessionsProvidersService, remoteAgentHostService);
		if (!folderUri) {
			return nativeHostService.openWindow({ remoteAuthority: null });
		}
		foldersToOpen.push({
			folderUri,
			label: folderUri.scheme === Schemas.vscodeRemote ? labelService.getWorkspaceLabel(folder.workingDirectory, { verbose: Verbosity.LONG }) : undefined,
		});
	}

	const chatSessionToOpen = getChatSessionToOpenInEditor(session);
	return nativeHostService.openWindow(foldersToOpen, { forceNewWindow: true, chatSessionToOpen });
}

function getSessionFolderUris(
	session: IActiveSession | undefined,
	sessionsProvidersService: ISessionsProvidersService,
	remoteAgentHostService: IRemoteAgentHostService,
): URI[] {
	// Kodia: a folder whose remote can't be opened in an editor window is left out
	return session?.activeChat.get().workspace.get()?.folders.flatMap(folder => {
		const folderUri = resolveRemoteFolderUri(folder.workingDirectory, session.providerId, sessionsProvidersService, remoteAgentHostService);
		return folderUri ? [folderUri] : [];
	}) ?? [];
}

/**
 * Provisional sessions remain owned by the Agents composer and may be replaced or disposed, so only materialized sessions are safe to share across windows.
 */
export function getChatSessionToOpenInEditor(session: IActiveSession | undefined): URI | undefined {
	return session?.isCreated.get() ? session.resource : undefined;
}

export class OpenVSCodeWindowAction extends Action2 {
	static readonly ID = OPEN_VSCODE_WINDOW_COMMAND_ID;

	constructor() {
		super({
			id: OpenVSCodeWindowAction.ID,
			// Kodia: a title bar button at the far right, where the IDE has its button to open the Agents window.
			title: localize2('switchToIDE', 'Switch to IDE'),
			icon: Codicon.code,
			f1: true,
			menu: [{
				id: Menus.TitleBarRightLayout,
				group: 'navigation',
				order: 1000, // after the account widget
				when: ContextKeyExpr.and(IsAuxiliaryWindowContext.toNegated(), IsPhoneLayoutContext.negate()),
			}],
			keybinding: {
				primary: KeyMod.CtrlCmd | KeyMod.Shift | KeyCode.KeyA,
				weight: KeybindingWeight.WorkbenchContrib,
				// On Linux, Ctrl+Shift+A is Toggle Block Comment, so defer to it in a focused writable editor.
				when: ContextKeyExpr.or(IsLinuxContext.toNegated(), EditorAreaFocusContext.toNegated(), EditorContextKeys.readOnly),
			},
		});
	}

	override async run(accessor: ServicesAccessor): Promise<void> {
		const nativeHostService = accessor.get(INativeHostService);
		const sessionsService = accessor.get(ISessionsService);
		const sessionsProvidersService = accessor.get(ISessionsProvidersService);
		const remoteAgentHostService = accessor.get(IRemoteAgentHostService);

		await switchToIDE(nativeHostService, getWindowId(mainWindow), sessionsService.activeSession.get(), sessionsProvidersService, remoteAgentHostService);
	}
}

/**
 * Kodia: focuses an editor window, preferring the one showing the active session's folder, and returns its id. When
 * no editor window is open, opens one on the active session's folders (or an empty one when the session has none),
 * and returns the id of that new window.
 */
export async function switchToIDE(
	nativeHostService: INativeHostService,
	currentWindowId: number,
	session: IActiveSession | undefined,
	sessionsProvidersService: ISessionsProvidersService,
	remoteAgentHostService: IRemoteAgentHostService,
): Promise<number | undefined> {
	const windows = await nativeHostService.getWindows({ includeAuxiliaryWindows: false });
	const editorWindows = windows.filter(w => w.id !== currentWindowId);
	if (!editorWindows.length) {
		await openSessionInVSCode(nativeHostService, session, sessionsProvidersService, remoteAgentHostService);
		// the window just opened is the one that wasn't there before
		const windowsAfter = await nativeHostService.getWindows({ includeAuxiliaryWindows: false });
		return windowsAfter.find(w => w.id !== currentWindowId && !windows.some(before => before.id === w.id))?.id;
	}

	const folderUris = getSessionFolderUris(session, sessionsProvidersService, remoteAgentHostService);
	const sessionWindow = editorWindows.find(({ workspace }) => isSingleFolderWorkspaceIdentifier(workspace) && folderUris.some(folderUri => isEqual(folderUri, workspace.uri)));
	const targetWindowId = (sessionWindow ?? editorWindows[0]).id;
	await nativeHostService.focusWindow({ targetWindowId });
	return targetWindowId;
}

// The command behind "Manage Models..." in the chat model picker: MANAGE_CHAT_COMMAND_ID in
// vs/workbench/contrib/chat/common/constants.ts, which the sessions layer can't import.
const MANAGE_MODELS_COMMAND_ID = 'workbench.action.chat.manage';

/**
 * Kodia: opens Kodia's settings, where its models are set up, in the editor window Switch to IDE goes to.
 * The Agents Window doesn't load Kodia's contribution, so its settings only exist in editor windows.
 */
export async function openKodiaSettingsInIDE(
	nativeHostService: INativeHostService,
	kodiaWindowsService: IKodiaWindowsService,
	currentWindowId: number,
	session: IActiveSession | undefined,
	sessionsProvidersService: ISessionsProvidersService,
	remoteAgentHostService: IRemoteAgentHostService,
): Promise<void> {
	const windowId = await switchToIDE(nativeHostService, currentWindowId, session, sessionsProvidersService, remoteAgentHostService);
	if (windowId !== undefined) {
		await kodiaWindowsService.openSettingsInWindow(windowId);
	}
}

/**
 * Kodia: "Manage Models..." in the Agents Window's model picker opens Kodia's settings instead of VS Code's language
 * models screen, which never lists Kodia's providers. The chat's own action registers the command once the workbench
 * has restored; this handler is registered right after it, so it takes precedence (the latest registration wins).
 * Registering it first would make the chat's action throw, and its other model actions would go missing.
 */
export class KodiaManageModelsContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.kodiaManageModels';

	constructor() {
		super();
		const override = () => this._register(CommandsRegistry.registerCommand(MANAGE_MODELS_COMMAND_ID, accessor => openKodiaSettingsInIDE(
			accessor.get(INativeHostService),
			accessor.get(IKodiaWindowsService),
			getWindowId(mainWindow),
			accessor.get(ISessionsService).activeSession.get(),
			accessor.get(ISessionsProvidersService),
			accessor.get(IRemoteAgentHostService),
		)));
		if (CommandsRegistry.getCommand(MANAGE_MODELS_COMMAND_ID)) {
			override();
			return;
		}
		const listener = this._register(CommandsRegistry.onDidRegisterCommand(id => {
			if (id === MANAGE_MODELS_COMMAND_ID) {
				listener.dispose();
				override();
			}
		}));
	}
}

export class ReturnToVSCodeEditorAction extends Action2 {

	constructor() {
		super({
			id: RETURN_TO_VSCODE_EDITOR_COMMAND_ID,
			title: localize2('returnToVSCodeEditor', 'Return to VS Code Editor'),
		});
	}

	override async run(accessor: ServicesAccessor): Promise<void> {
		const nativeHostService = accessor.get(INativeHostService);
		await returnToVSCodeEditor(nativeHostService, getWindowId(mainWindow));
	}
}

export class ShouldShowReturnToVSCodeEditorAction extends Action2 {

	constructor() {
		super({
			id: SHOULD_SHOW_RETURN_TO_VSCODE_EDITOR_COMMAND_ID,
			title: localize2('shouldShowReturnToVSCodeEditor', 'Check Whether to Show Return to VS Code Editor'),
		});
	}

	override async run(accessor: ServicesAccessor): Promise<boolean> {
		const nativeHostService = accessor.get(INativeHostService);
		const windows = await nativeHostService.getWindows({ includeAuxiliaryWindows: false });
		return shouldShowReturnToVSCodeEditor(windows, getWindowId(mainWindow));
	}
}

export function shouldShowReturnToVSCodeEditor(windows: readonly IOpenedMainWindow[], currentWindowId: number): boolean {
	return !windows.some(window => window.id !== currentWindowId);
}

export async function returnToVSCodeEditor(nativeHostService: INativeHostService, currentWindowId: number): Promise<void> {
	await nativeHostService.openWindow();
	await nativeHostService.closeWindow({ targetWindowId: currentWindowId });
}

export class OpenInVSCodeWidgetContribution extends Disposable implements IWorkbenchContribution {

	static readonly ID = 'workbench.contrib.openInVSCode.widget';

	constructor(
		@IActionViewItemService actionViewItemService: IActionViewItemService,
		@IInstantiationService instantiationService: IInstantiationService,
	) {
		super();
		this._register(actionViewItemService.register(Menus.TitleBarCenterRight, OpenSessionInVSCodeAction.ID, (action, options) => {
			return instantiationService.createInstance(OpenInVSCodeTitleBarWidget, action, options, OpenVSCodeWindowAction.ID);
		}, undefined));
	}
}
