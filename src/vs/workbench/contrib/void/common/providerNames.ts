/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

// The names of the providers, apart from voidSettingsTypes.ts: modelCapabilities.ts needs them, and voidSettingsTypes.ts
// imports modelCapabilities.ts (a module that imports nothing at run time breaks the cycle).
import type { defaultProviderSettings } from './modelCapabilities.js';

/** The providers Kodia knows. */
export type BuiltinProviderName = keyof typeof defaultProviderSettings

/**
 * Kodia: an OpenAI-compatible provider the user added besides the first one, `openAICompatible`. Each has its own name,
 * base URL, API key and models. The id after the dash is random, with no dash or slash: the Agents Window names a model
 * `<provider>/<model>`.
 */
export type AddedOpenAICompatibleProviderName = `openAICompatible-${string}`

export type ProviderName = BuiltinProviderName | AddedOpenAICompatibleProviderName

/** The first OpenAI-compatible provider, or one the user added. */
export type OpenAICompatibleProviderName = 'openAICompatible' | AddedOpenAICompatibleProviderName

const addedOpenAICompatibleProviderNameRegex = /^openAICompatible-[a-z0-9]+$/i

export const isAddedOpenAICompatibleProviderName = (name: string): name is AddedOpenAICompatibleProviderName => addedOpenAICompatibleProviderNameRegex.test(name)

/** The first OpenAI-compatible provider, or one the user added. */
export const isOpenAICompatibleProviderName = (name: string): name is OpenAICompatibleProviderName =>
	name === 'openAICompatible' || isAddedOpenAICompatibleProviderName(name)

/** The provider Kodia talks to for a provider name: an added OpenAI-compatible provider is one more `openAICompatible`. */
export const builtinProviderNameOf = (providerName: ProviderName): BuiltinProviderName =>
	isAddedOpenAICompatibleProviderName(providerName) ? 'openAICompatible' : providerName
