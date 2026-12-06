/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { createDecorator } from '../../../../platform/instantiation/common/instantiation.js';

// Kodia: 9router (https://github.com/decolua/9router), a router on the user's computer in front of the providers and
// subscriptions they connect on its dashboard. For a provider added from the 9router preset, Kodia starts it when it
// doesn't answer, and gets an API key named "kodia" from it, the way 9router's own command does on the same computer.

export const NINE_ROUTER_CHANNEL = 'void-channel-nine-router';

/** The name of the API key Kodia gets, or creates, in 9router. */
export const NINE_ROUTER_KEY_NAME = 'kodia';

export type NineRouterEnsureFailureReason =
	| 'not-local' // the endpoint isn't on this computer: the user gives the key of that 9router
	| 'not-installed'
	| 'server-timeout'
	| 'no-key';

export type NineRouterEnsureResult =
	| { ok: true; apiKey: string | undefined; action: 'already-running' | 'started' } // the key when it was asked for
	| { ok: false; reason: NineRouterEnsureFailureReason; errorMessage: string };

export interface INineRouterMainService {
	readonly _serviceBrand: undefined;
	/** Starts 9router when its endpoint, on this computer, doesn't answer, and gets Kodia's API key from it if asked. */
	ensureReady(options: { endpoint: string; getKey: boolean }): Promise<NineRouterEnsureResult>;
}

export const INineRouterMainService = createDecorator<INineRouterMainService>('nineRouterMainService');
