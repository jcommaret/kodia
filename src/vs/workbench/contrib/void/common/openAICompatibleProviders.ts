/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

// Kodia: several OpenAI-compatible providers (llama.cpp, a server of the company, another port of MLX...). The first one
// is the provider 'openAICompatible' of the settings before there could be several: what the user had set up for it,
// and the model selections, options and overrides of its models, stay as they were. The others are added by the user.

import { deepClone } from '../../../../base/common/objects.js';
import { generateUuid } from '../../../../base/common/uuid.js';
import { dedupeProviderModels } from './localSingleModelProviders.js';
import type { VoidSettingsState } from './voidSettingsService.js';
import type { OpenAICompatiblePreset } from './openAICompatiblePresets.js';
import { AddedOpenAICompatibleProviderName, builtinProviderNameOf, builtinProviderNames, defaultOpenAICompatibleTitle, defaultSettingsOfProvider, displayInfoOfProviderName, isAddedOpenAICompatibleProviderName, isOpenAICompatibleProviderName, providerNamesOf, ProviderName, SettingsOfProvider, VoidStatefulModelInfo } from './voidSettingsTypes.js';

type ProviderSettingsState = Pick<VoidSettingsState, 'settingsOfProvider' | 'optionsOfModelSelection' | 'overridesOfModel'>;

const randomId = () => generateUuid().replace(/-/g, '').slice(0, 8);

/** A name no provider of the settings has. */
export const newAddedOpenAICompatibleProviderName = (settingsOfProvider: SettingsOfProvider, newId: () => string = randomId): AddedOpenAICompatibleProviderName => {
	for (; ;) {
		const providerName: AddedOpenAICompatibleProviderName = `openAICompatible-${newId()}`;
		if (!(providerName in settingsOfProvider)) {
			return providerName;
		}
	}
};

/**
 * "OpenAI-Compatible 2", or the next number no OpenAI-compatible provider is named with. A preset's provider is named
 * after the preset ("9router"), with a number when another provider has that name ("9router 2").
 */
export const displayNameOfNewOpenAICompatibleProvider = (settingsOfProvider: SettingsOfProvider, preset?: OpenAICompatiblePreset): string => {
	const titles = new Set(providerNamesOf(settingsOfProvider)
		.filter(isOpenAICompatibleProviderName)
		.map(providerName => displayInfoOfProviderName(providerName, settingsOfProvider).title));
	if (preset && !titles.has(preset.title)) {
		return preset.title;
	}
	const title = preset?.title ?? defaultOpenAICompatibleTitle;
	for (let n = 2; ; n++) {
		const displayName = `${title} ${n}`;
		if (!titles.has(displayName)) {
			return displayName;
		}
	}
};

/** The settings with one more OpenAI-compatible provider, not set up yet: a preset's has its base URL. */
export const settingsWithAddedOpenAICompatibleProvider = (settingsOfProvider: SettingsOfProvider, providerName: AddedOpenAICompatibleProviderName, displayName: string, preset?: OpenAICompatiblePreset): SettingsOfProvider => ({
	...settingsOfProvider,
	[providerName]: {
		...deepClone(defaultSettingsOfProvider.openAICompatible),
		displayName,
		...preset ? { endpoint: preset.endpoint, preset: preset.id } : {},
	},
});

/**
 * The state without an OpenAI-compatible provider: one the user added goes, with the options and overrides of its
 * models. The first one, `openAICompatible`, can't go: it's set back to how it was before the user set it up. A model
 * selection of the provider is no longer valid, and the settings service picks another one.
 */
export const stateWithoutOpenAICompatibleProvider = <S extends ProviderSettingsState>(state: S, providerName: 'openAICompatible' | AddedOpenAICompatibleProviderName): S => {
	const settingsOfProvider = { ...state.settingsOfProvider };
	const overridesOfModel = { ...state.overridesOfModel };
	if (isAddedOpenAICompatibleProviderName(providerName)) {
		delete settingsOfProvider[providerName];
		delete overridesOfModel[providerName];
	} else {
		settingsOfProvider.openAICompatible = deepClone(defaultSettingsOfProvider.openAICompatible);
		overridesOfModel.openAICompatible = {};
	}

	const optionsOfModelSelection = { ...state.optionsOfModelSelection };
	for (const featureName of Object.keys(optionsOfModelSelection) as (keyof typeof optionsOfModelSelection)[]) {
		const { [providerName]: _removed, ...optionsOfOtherProviders } = optionsOfModelSelection[featureName] ?? {};
		optionsOfModelSelection[featureName] = optionsOfOtherProviders;
	}

	return { ...state, settingsOfProvider, overridesOfModel, optionsOfModelSelection };
};

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The provider settings of a stored state, saved by this Kodia or an older one: each provider Kodia knows, with the
 * settings a newer Kodia added at their default, and the OpenAI-compatible providers the user added. Anything else
 * (a provider Kodia no longer has) is dropped.
 */
export const settingsOfProviderOfStoredState = (stored: unknown): SettingsOfProvider => {
	const storedSettingsOfProvider = isObject(stored) ? stored : {};
	const providerNames: ProviderName[] = [...builtinProviderNames, ...Object.keys(storedSettingsOfProvider).filter(isAddedOpenAICompatibleProviderName)];

	const settingsOfProvider = {} as SettingsOfProvider;
	for (const providerName of providerNames) {
		const storedSettings = storedSettingsOfProvider[providerName];
		const settings = {
			...deepClone(defaultSettingsOfProvider[builtinProviderNameOf(providerName)]),
			...(isObject(storedSettings) ? storedSettings : {}),
		} as SettingsOfProvider[ProviderName];

		if (!Array.isArray(settings.models)) {
			settings.models = deepClone(defaultSettingsOfProvider[builtinProviderNameOf(providerName)].models);
		}
		// conversion from 1.0.3 to 1.2.5 (can remove this when enough people update)
		for (const m of settings.models) {
			if (!m.type) {
				const old = (m as VoidStatefulModelInfo & { isAutodetected?: boolean; isDefault?: boolean });
				m.type = old.isAutodetected ? 'autodetected' : old.isDefault ? 'default' : 'custom';
			}
		}
		// remove when enough people have had it run (default is now {})
		if (isOpenAICompatibleProviderName(providerName) && !settings.headersJSON) {
			settings.headersJSON = '{}';
		}
		settings.models = dedupeProviderModels(providerName, settings.models);

		(settingsOfProvider as Record<ProviderName, SettingsOfProvider[ProviderName]>)[providerName] = settings;
	}
	return settingsOfProvider;
};
