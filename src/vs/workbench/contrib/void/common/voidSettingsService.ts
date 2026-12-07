/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { Emitter, Event } from '../../../../base/common/event.js';
import { Disposable } from '../../../../base/common/lifecycle.js';
import { deepClone } from '../../../../base/common/objects.js';
import { IEncryptionService } from '../../../../platform/encryption/common/encryptionService.js';
import { registerSingleton, InstantiationType } from '../../../../platform/instantiation/common/extensions.js';
import { createDecorator } from '../../../../platform/instantiation/common/instantiation.js';
import { IStorageService, StorageScope, StorageTarget } from '../../../../platform/storage/common/storage.js';
import { IMetricsService } from './metricsService.js';
import { defaultModelsOfProvider, defaultProviderSettings, getModelCapabilities, StoredModelOverrides, setDetectedModelOptions, VoidStaticModelInfo } from './modelCapabilities.js';
import { displayNameOfNewOpenAICompatibleProvider, newAddedOpenAICompatibleProviderName, settingsOfProviderOfStoredState, settingsWithAddedOpenAICompatibleProvider, stateWithoutOpenAICompatibleProvider } from './openAICompatibleProviders.js';
import { OpenAICompatiblePresetId, presetOfId } from './openAICompatiblePresets.js';
import { DetectedModel } from './providerModels.js';
import { instructionsFrameworkContentForKodia } from './instructionsFrameworks.js';
import { VOID_SETTINGS_STORAGE_KEY } from './storageKeys.js';
import { isMacintosh } from '../../../../base/common/platform.js';
import { dedupeProviderModels, normalizeAutodetectedModelNamesForProvider } from './localSingleModelProviders.js';
import { AddedOpenAICompatibleProviderName, builtinProviderNameOf, defaultSettingsOfProvider, displayInfoOfProviderName, FeatureName, ProviderName, ModelSelectionOfFeature, SettingsOfProvider, SettingName, providerNamesOf, ModelSelection, modelSelectionsEqual, featureNames, VoidStatefulModelInfo, GlobalSettings, GlobalSettingName, defaultGlobalSettings, ModelSelectionOptions, OptionsOfModelSelection, ChatMode, OverridesOfModel, defaultOverridesOfModel, MCPUserStateOfName as MCPUserStateOfName, MCPUserState, RefreshableProviderName, refreshableProviderNames } from './voidSettingsTypes.js';


// name is the name in the dropdown
export type ModelOption = { name: string, selection: ModelSelection }



type SetSettingOfProviderFn = <S extends SettingName>(
	providerName: ProviderName,
	settingName: S,
	newVal: SettingsOfProvider[ProviderName][S extends keyof SettingsOfProvider[ProviderName] ? S : never],
) => Promise<void>;

type SetModelSelectionOfFeatureFn = <K extends FeatureName>(
	featureName: K,
	newVal: ModelSelectionOfFeature[K],
) => Promise<void>;

type SetGlobalSettingFn = <T extends GlobalSettingName>(settingName: T, newVal: GlobalSettings[T]) => void;

type SetOptionsOfModelSelection = (featureName: FeatureName, providerName: ProviderName, modelName: string, newVal: Partial<ModelSelectionOptions>) => void


export type VoidSettingsState = {
	readonly settingsOfProvider: SettingsOfProvider; // optionsOfProvider
	readonly modelSelectionOfFeature: ModelSelectionOfFeature; // stateOfFeature
	readonly optionsOfModelSelection: OptionsOfModelSelection;
	readonly overridesOfModel: OverridesOfModel;
	readonly globalSettings: GlobalSettings;
	readonly mcpUserStateOfName: MCPUserStateOfName; // user-controlled state of MCP servers

	readonly _modelOptions: ModelOption[] // computed based on the two above items
}

// type RealVoidSettings = Exclude<keyof VoidSettingsState, '_modelOptions'>
// type EventProp<T extends RealVoidSettings = RealVoidSettings> = T extends 'globalSettings' ? [T, keyof VoidSettingsState[T]] : T | 'all'


export interface IVoidSettingsService {
	readonly _serviceBrand: undefined;
	readonly state: VoidSettingsState; // in order to play nicely with react, you should immutably change state
	readonly waitForInitState: Promise<void>;

	onDidChangeState: Event<void>;

	setSettingOfProvider: SetSettingOfProviderFn;
	setModelSelectionOfFeature: SetModelSelectionOfFeatureFn;
	setOptionsOfModelSelection: SetOptionsOfModelSelection;
	setGlobalSetting: SetGlobalSettingFn;
	// setMCPServerStates: (newStates: MCPServerStates) => Promise<void>;

	// setting to undefined CLEARS it, unlike others:
	/** Replaces the model's overrides: a setting left out goes back to Kodia's default. `undefined` removes them all. */
	setOverridesOfModel(providerName: ProviderName, modelName: string, overrides: StoredModelOverrides | undefined): Promise<void>;

	dangerousSetState(newState: VoidSettingsState): Promise<void>;
	resetState(): Promise<void>;

	// Kodia: `capabilitiesOfModel` is what the server says of a model (its context window), by model name
	setAutodetectedModels(providerName: ProviderName, modelNames: string[], logging: object, capabilitiesOfModel?: Record<string, Partial<VoidStaticModelInfo> | undefined>): void;
	// Kodia: the models a provider's API lists besides its default one (on OpenRouter, its free and most used models),
	// with their capabilities. New ones are switched off, but for `shownModelNames` (the most used, OpenRouter's free ones)
	setDetectedModels(providerName: ProviderName, models: DetectedModel[], shownModelNames?: readonly string[]): void;
	toggleModelHidden(providerName: ProviderName, modelName: string): void;
	addModel(providerName: ProviderName, modelName: string): void;
	deleteModel(providerName: ProviderName, modelName: string): boolean;

	/** Kodia: adds an OpenAI-compatible provider, not set up yet, and returns its name. */
	/** Kodia: adds an OpenAI-compatible provider, from a preset (9router...) or not */
	addOpenAICompatibleProvider(presetId?: OpenAICompatiblePresetId): Promise<AddedOpenAICompatibleProviderName>;
	/** Kodia: removes an OpenAI-compatible provider the user added; the first one, `openAICompatible`, is set back to its defaults. */
	removeOpenAICompatibleProvider(providerName: 'openAICompatible' | AddedOpenAICompatibleProviderName): Promise<void>;

	addMCPUserStateOfNames(userStateOfName: MCPUserStateOfName): Promise<void>;
	removeMCPUserStateOfNames(serverNames: string[]): Promise<void>;
	setMCPServerState(serverName: string, state: MCPUserState): Promise<void>;
}




const _modelsWithSwappedInNewModels = (options: { providerName: ProviderName, existingModels: VoidStatefulModelInfo[], models: string[], type: 'autodetected' | 'default', capabilitiesOfModel?: Record<string, Partial<VoidStaticModelInfo> | undefined>, hideNewModels?: boolean, shownNewModels?: readonly string[] }) => {
	const { providerName, existingModels, models, type, capabilitiesOfModel, hideNewModels, shownNewModels } = options

	const existingModelsMap: Record<string, VoidStatefulModelInfo> = {}
	for (const existingModel of existingModels) {
		existingModelsMap[existingModel.modelName] = existingModel
	}

	const newDefaultModels = models.map((modelName, i) => {
		const existingModel = existingModelsMap[modelName]
		const detectedCapabilities = capabilitiesOfModel?.[modelName]
		const isHidden = existingModel ? !!existingModel.isHidden : !!hideNewModels && !shownNewModels?.includes(modelName)
		return { modelName, type, isHidden, ...detectedCapabilities ? { detectedCapabilities } : {} }
	})

	return dedupeProviderModels(providerName, [
		...newDefaultModels, // swap out all the models of this type for the new models of this type
		...existingModels.filter(m => {
			const keep = m.type !== type
			return keep
		})
	])
}

export const modelFilterOfFeatureName: {
	[featureName in FeatureName]: {
		filter: (
			o: ModelSelection,
			opts: { chatMode: ChatMode, overridesOfModel: OverridesOfModel }
		) => boolean;
		emptyMessage: null | { message: string, priority: 'always' | 'fallback' }
	} } = {
	'Autocomplete': { filter: (o, opts) => getModelCapabilities(o.providerName, o.modelName, opts.overridesOfModel).supportsFIM, emptyMessage: { message: 'No models support FIM', priority: 'always' } },
	'Chat': { filter: o => true, emptyMessage: null, },
	'Ctrl+K': { filter: o => true, emptyMessage: null, },
	'Apply': { filter: o => true, emptyMessage: null, },
	'SCM': { filter: o => true, emptyMessage: null, },
}


const _stateWithMergedDefaultModels = (state: VoidSettingsState): VoidSettingsState => {
	let newSettingsOfProvider = state.settingsOfProvider

	// recompute default models
	for (const providerName of providerNamesOf(newSettingsOfProvider)) {
		const defaultModels = defaultSettingsOfProvider[builtinProviderNameOf(providerName)]?.models ?? []
		const defaultModelNames = defaultModels.map(m => m.modelName)
		// Kodia: a model that is no longer a default stays when the user had switched it on, as a model of their own
		// (the provider's list of models brings it back as a detected one, see providerModelsContrib.ts)
		const currentModels = (newSettingsOfProvider[providerName]?.models ?? []).map(m =>
			m.type === 'default' && !m.isHidden && !defaultModelNames.includes(m.modelName) ? { ...m, type: 'custom' as const } : m)
		const newModels = _modelsWithSwappedInNewModels({ providerName, existingModels: currentModels, models: defaultModelNames, type: 'default' })
		newSettingsOfProvider = {
			...newSettingsOfProvider,
			[providerName]: {
				...newSettingsOfProvider[providerName],
				models: newModels,
			},
		}
	}
	return {
		...state,
		settingsOfProvider: newSettingsOfProvider,
	}
}

// The models of the model menus: those switched on, of the providers that are set up (each OpenAI-compatible provider
// the user added is one more provider). A model two providers have is named with its provider.
export const modelOptionsOf = (settingsOfProvider: SettingsOfProvider): ModelOption[] => {
	const providerNames = providerNamesOf(settingsOfProvider)

	const visibleModelNameCounts = new Map<string, number>()
	for (const providerName of providerNames) {
		if (!settingsOfProvider[providerName]._didFillInProviderSettings) continue
		for (const { modelName, isHidden } of settingsOfProvider[providerName].models) {
			if (isHidden) continue
			visibleModelNameCounts.set(modelName, (visibleModelNameCounts.get(modelName) ?? 0) + 1)
		}
	}

	const modelOptions: ModelOption[] = []
	for (const providerName of providerNames) {
		const providerTitle = displayInfoOfProviderName(providerName, settingsOfProvider).title
		if (!settingsOfProvider[providerName]._didFillInProviderSettings) continue // if disabled, don't display model options
		for (const { modelName, isHidden } of settingsOfProvider[providerName].models) {
			if (isHidden) continue
			const showProviderInName = (visibleModelNameCounts.get(modelName) ?? 0) > 1
			const name = showProviderInName ? `${modelName} (${providerTitle})` : modelName
			modelOptions.push({ name, selection: { providerName, modelName } })
		}
	}
	return modelOptions
}

// Kodia: what the last check of each local server found (see IRefreshModelService): running ('finished'), not running
// ('error'), or nothing yet
export type LastAnswerOfProvider = Record<RefreshableProviderName, 'finished' | 'error' | null>

// While Kodia detects local servers, the models of one show only while Kodia finds it running (and not before its first
// answer). Detection off, Kodia doesn't check the servers: their models show as before.
export const isUndetectedLocalProvider = (providerName: ProviderName, autoRefreshModels: boolean, lastAnswerOf: LastAnswerOfProvider): boolean =>
	autoRefreshModels
	&& (refreshableProviderNames as readonly ProviderName[]).includes(providerName)
	&& lastAnswerOf[providerName as RefreshableProviderName] !== 'finished'

// The models the model menus list. The selections stay as they are (they're checked against modelOptionsOf): a model
// of a server that stopped stays selected, and is listed again once its server runs.
export const shownModelOptionsOf = (modelOptions: readonly ModelOption[], autoRefreshModels: boolean, lastAnswerOf: LastAnswerOfProvider): ModelOption[] =>
	modelOptions.filter(({ selection: { providerName } }) => !isUndetectedLocalProvider(providerName, autoRefreshModels, lastAnswerOf))

// Whether the model menus say that Kodia detects local servers: while it does and finds no model on one (none running,
// or none of those running has a model)
export const isNoLocalModelDetected = (settingsOfProvider: SettingsOfProvider, autoRefreshModels: boolean, lastAnswerOf: LastAnswerOfProvider): boolean =>
	autoRefreshModels && refreshableProviderNames.every(providerName => lastAnswerOf[providerName] !== 'finished' || settingsOfProvider[providerName].models.length === 0)

const _validatedModelState = (state: Omit<VoidSettingsState, '_modelOptions'>): VoidSettingsState => {

	let newSettingsOfProvider = state.settingsOfProvider

	const providerNames = providerNamesOf(newSettingsOfProvider)

	// recompute _didFillInProviderSettings
	for (const providerName of providerNames) {
		const settingsAtProvider = newSettingsOfProvider[providerName]

		const didFillInProviderSettings = Object.keys(defaultProviderSettings[builtinProviderNameOf(providerName)]).every(key => !!settingsAtProvider[key as keyof typeof settingsAtProvider])

		if (didFillInProviderSettings === settingsAtProvider._didFillInProviderSettings) continue

		newSettingsOfProvider = {
			...newSettingsOfProvider,
			[providerName]: {
				...settingsAtProvider,
				_didFillInProviderSettings: didFillInProviderSettings,
			},
		}
	}

	// dedupe models (aliases, default+custom overlap, persisted legacy ids)
	for (const providerName of providerNames) {
		const models = newSettingsOfProvider[providerName].models
		const deduped = dedupeProviderModels(providerName, models)
		if (deduped.length !== models.length || deduped.some((m, i) => m.modelName !== models[i]?.modelName || m.type !== models[i]?.type || m.isHidden !== models[i]?.isHidden)) {
			newSettingsOfProvider = {
				...newSettingsOfProvider,
				[providerName]: {
					...newSettingsOfProvider[providerName],
					models: deduped,
				},
			}
		}
	}

	// the capabilities of the models detected through a provider's API, for getModelCapabilities
	setDetectedModelOptions(newSettingsOfProvider)

	// update model options
	const newModelOptions = modelOptionsOf(newSettingsOfProvider)

	// now that model options are updated, make sure the selection is valid
	// if the user-selected model is no longer in the list, update the selection for each feature that needs it to something relevant (the 0th model available, or null)
	let newModelSelectionOfFeature = state.modelSelectionOfFeature
	for (const featureName of featureNames) {

		const { filter } = modelFilterOfFeatureName[featureName]
		const filterOpts = { chatMode: state.globalSettings.chatMode, overridesOfModel: state.overridesOfModel }
		const modelOptionsForThisFeature = newModelOptions.filter((o) => filter(o.selection, filterOpts))

		const modelSelectionAtFeature = newModelSelectionOfFeature[featureName]
		const selnIdx = modelSelectionAtFeature === null ? -1 : modelOptionsForThisFeature.findIndex(m => modelSelectionsEqual(m.selection, modelSelectionAtFeature))

		if (selnIdx !== -1) continue // no longer in list, so update to 1st in list or null

		newModelSelectionOfFeature = {
			...newModelSelectionOfFeature,
			[featureName]: modelOptionsForThisFeature.length === 0 ? null : modelOptionsForThisFeature[0].selection
		}
	}


	const newState = {
		...state,
		settingsOfProvider: newSettingsOfProvider,
		modelSelectionOfFeature: newModelSelectionOfFeature,
		overridesOfModel: state.overridesOfModel,
		_modelOptions: newModelOptions,
	} satisfies VoidSettingsState

	return newState
}





const defaultState = () => {
	const d: VoidSettingsState = {
		settingsOfProvider: deepClone(defaultSettingsOfProvider),
		modelSelectionOfFeature: { 'Chat': null, 'Ctrl+K': null, 'Autocomplete': null, 'Apply': null, 'SCM': null },
		globalSettings: deepClone(defaultGlobalSettings),
		optionsOfModelSelection: { 'Chat': {}, 'Ctrl+K': {}, 'Autocomplete': {}, 'Apply': {}, 'SCM': {} },
		overridesOfModel: deepClone(defaultOverridesOfModel),
		_modelOptions: [], // computed later
		mcpUserStateOfName: {},
	}
	return d
}


export const IVoidSettingsService = createDecorator<IVoidSettingsService>('VoidSettingsService');
class VoidSettingsService extends Disposable implements IVoidSettingsService {
	_serviceBrand: undefined;

	private readonly _onDidChangeState = new Emitter<void>();
	readonly onDidChangeState: Event<void> = this._onDidChangeState.event; // this is primarily for use in react, so react can listen + update on state changes

	state: VoidSettingsState;

	private readonly _resolver: () => void
	waitForInitState: Promise<void> // await this if you need a valid state initially

	constructor(
		@IStorageService private readonly _storageService: IStorageService,
		@IEncryptionService private readonly _encryptionService: IEncryptionService,
		@IMetricsService private readonly _metricsService: IMetricsService,
		// could have used this, but it's clearer the way it is (+ slightly different eg StorageTarget.USER)
		// @ISecretStorageService private readonly _secretStorageService: ISecretStorageService,
	) {
		super()

		// at the start, we haven't read the partial config yet, but we need to set state to something
		this.state = defaultState()
		let resolver: () => void = () => { }
		this.waitForInitState = new Promise((res, rej) => resolver = res)
		this._resolver = resolver

		this.readAndInitializeState()

		// another window changed the settings (several editor windows, or one and the Agents Window, may be open)
		this._register(this._storageService.onDidChangeValue(StorageScope.APPLICATION, VOID_SETTINGS_STORAGE_KEY, this._store)(e => {
			if (!e.external) return
			const value = this._storageService.get(VOID_SETTINGS_STORAGE_KEY, StorageScope.APPLICATION)
			if (value !== undefined && this._isEchoOfStoredValue(value)) return
			this.readAndInitializeState()
		}))
	}

	// The main process sends a window what the window stored too, as an external change, and may send it after the window
	// stored a newer value: reading it back would undo the newer changes (an OpenAI-compatible provider just added...). It
	// sends it within a moment: an older value of the window that comes later is another window's, which went back to it.
	private _lastStoredValue: string | undefined
	private _recentlyStoredValues: { value: string; time: number }[] = []
	private static readonly _ECHO_DELAY_MS = 3000

	private _isEchoOfStoredValue(value: string): boolean {
		return value === this._lastStoredValue || this._recentStoredValues().some(v => v.value === value)
	}

	private _recentStoredValues() {
		const now = Date.now()
		return this._recentlyStoredValues = this._recentlyStoredValues.filter(v => now - v.time < VoidSettingsService._ECHO_DELAY_MS)
	}




	dangerousSetState = async (newState: VoidSettingsState) => {
		this.state = _validatedModelState(newState)
		await this._storeState()
		this._onDidChangeState.fire()
		this._onUpdate_syncApplyToChat()
		this._onUpdate_syncSCMToChat()
	}
	async resetState() {
		await this.dangerousSetState(defaultState())
	}




	async readAndInitializeState() {
		let readS: VoidSettingsState
		try {
			readS = await this._readState();
			// 1.0.3 addition, remove when enough users have had this code run
			if (readS.globalSettings.includeToolLintErrors === undefined) readS.globalSettings.includeToolLintErrors = true

			// autoapprove is now an obj not a boolean (1.2.5)
			if (typeof readS.globalSettings.autoApprove === 'boolean') readS.globalSettings.autoApprove = {}

			// 1.3.5 add source control feature
			if (readS.modelSelectionOfFeature && !readS.modelSelectionOfFeature['SCM']) {
				readS.modelSelectionOfFeature['SCM'] = deepClone(readS.modelSelectionOfFeature['Chat'])
				readS.optionsOfModelSelection['SCM'] = deepClone(readS.optionsOfModelSelection['Chat'])
			}
			// add disableSystemMessage feature
			if (readS.globalSettings.disableSystemMessage === undefined) readS.globalSettings.disableSystemMessage = false;
			
			// add autoAcceptLLMChanges feature
			if (readS.globalSettings.autoAcceptLLMChanges === undefined) readS.globalSettings.autoAcceptLLMChanges = false;

			if (readS.globalSettings.autoSetupMlx === undefined) {
				readS.globalSettings.autoSetupMlx = isMacintosh;
			}

			if (!Array.isArray(readS.globalSettings.instructionsFrameworks)) readS.globalSettings.instructionsFrameworks = []
			// frameworks downloaded before Kodia adapted them, such as AIDD
			readS.globalSettings.instructionsFrameworks = readS.globalSettings.instructionsFrameworks.map(f =>
				typeof f?.content === 'string' ? { ...f, content: instructionsFrameworkContentForKodia(f.id, f.content) } : f)
		}
		catch (e) {
			readS = defaultState()
		}

		// the stored data structure might be outdated, so we need to update it here
		try {
			readS = {
				...defaultState(),
				...readS,
				// no idea why this was here, seems like a bug
				// ...defaultSettingsOfProvider,
				// ...readS.settingsOfProvider,
			}

			// the providers Kodia knows, and the OpenAI-compatible ones the user added
			readS = { ...readS, settingsOfProvider: settingsOfProviderOfStoredState(readS.settingsOfProvider) }
		}

		catch (e) {
			readS = defaultState()
		}

		this.state = readS
		this.state = _stateWithMergedDefaultModels(this.state)
		this.state = _validatedModelState(this.state);


		this._resolver();
		this._onDidChangeState.fire();

	}


	private async _readState(): Promise<VoidSettingsState> {
		const encryptedState = this._storageService.get(VOID_SETTINGS_STORAGE_KEY, StorageScope.APPLICATION)

		if (!encryptedState)
			return defaultState()

		const stateStr = await this._encryptionService.decrypt(encryptedState)
		const state = JSON.parse(stateStr)
		return state
	}


	private async _storeState() {
		const state = this.state
		const encryptedState = await this._encryptionService.encrypt(JSON.stringify(state))
		this._lastStoredValue = encryptedState
		this._recentStoredValues().push({ value: encryptedState, time: Date.now() })
		this._storageService.store(VOID_SETTINGS_STORAGE_KEY, encryptedState, StorageScope.APPLICATION, StorageTarget.USER);
	}

	setSettingOfProvider: SetSettingOfProviderFn = async (providerName, settingName, newVal) => {

		const newModelSelectionOfFeature = this.state.modelSelectionOfFeature

		const newOptionsOfModelSelection = this.state.optionsOfModelSelection

		const newSettingsOfProvider: SettingsOfProvider = {
			...this.state.settingsOfProvider,
			[providerName]: {
				...this.state.settingsOfProvider[providerName],
				[settingName]: newVal,
			}
		}

		const newGlobalSettings = this.state.globalSettings
		const newOverridesOfModel = this.state.overridesOfModel
		const newMCPUserStateOfName = this.state.mcpUserStateOfName

		const newState = {
			modelSelectionOfFeature: newModelSelectionOfFeature,
			optionsOfModelSelection: newOptionsOfModelSelection,
			settingsOfProvider: newSettingsOfProvider,
			globalSettings: newGlobalSettings,
			overridesOfModel: newOverridesOfModel,
			mcpUserStateOfName: newMCPUserStateOfName,
		}

		this.state = _validatedModelState(newState)

		await this._storeState()
		this._onDidChangeState.fire()

	}


	private _onUpdate_syncApplyToChat() {
		// if sync is turned on, sync (call this whenever Chat model or !!sync changes)
		this.setModelSelectionOfFeature('Apply', deepClone(this.state.modelSelectionOfFeature['Chat']))
	}

	private _onUpdate_syncSCMToChat() {
		this.setModelSelectionOfFeature('SCM', deepClone(this.state.modelSelectionOfFeature['Chat']))
	}

	setGlobalSetting: SetGlobalSettingFn = async (settingName, newVal) => {
		const newState: VoidSettingsState = {
			...this.state,
			globalSettings: {
				...this.state.globalSettings,
				[settingName]: newVal
			}
		}
		this.state = _validatedModelState(newState)
		await this._storeState()
		this._onDidChangeState.fire()

		// hooks
		if (this.state.globalSettings.syncApplyToChat) this._onUpdate_syncApplyToChat()
		if (this.state.globalSettings.syncSCMToChat) this._onUpdate_syncSCMToChat()

	}


	setModelSelectionOfFeature: SetModelSelectionOfFeatureFn = async (featureName, newVal) => {
		const newState: VoidSettingsState = {
			...this.state,
			modelSelectionOfFeature: {
				...this.state.modelSelectionOfFeature,
				[featureName]: newVal
			}
		}

		this.state = _validatedModelState(newState)

		await this._storeState()
		this._onDidChangeState.fire()

		// hooks
		if (featureName === 'Chat') {
			// When Chat model changes, update synced features
			this._onUpdate_syncApplyToChat()
			this._onUpdate_syncSCMToChat()
		}
	}


	setOptionsOfModelSelection = async (featureName: FeatureName, providerName: ProviderName, modelName: string, newVal: Partial<ModelSelectionOptions>) => {
		const newState: VoidSettingsState = {
			...this.state,
			optionsOfModelSelection: {
				...this.state.optionsOfModelSelection,
				[featureName]: {
					...this.state.optionsOfModelSelection[featureName],
					[providerName]: {
						...this.state.optionsOfModelSelection[featureName][providerName],
						[modelName]: {
							...this.state.optionsOfModelSelection[featureName][providerName]?.[modelName],
							...newVal
						}
					}
				}
			}
		}
		this.state = _validatedModelState(newState)

		await this._storeState()
		this._onDidChangeState.fire()
	}

	setOverridesOfModel = async (providerName: ProviderName, modelName: string, overrides: StoredModelOverrides | undefined) => {
		const newState: VoidSettingsState = {
			...this.state,
			overridesOfModel: {
				...this.state.overridesOfModel,
				[providerName]: {
					...this.state.overridesOfModel[providerName],
					[modelName]: overrides === undefined || Object.keys(overrides).length === 0 ? undefined : { ...overrides },
				}
			}
		};

		this.state = _validatedModelState(newState);
		await this._storeState();
		this._onDidChangeState.fire();

		this._metricsService.capture('Update Model Overrides', { providerName, modelName, overrides });
	}




	setAutodetectedModels(providerName: ProviderName, autodetectedModelNames: string[], logging: object, capabilitiesOfModel?: Record<string, Partial<VoidStaticModelInfo> | undefined>) {

		const { models } = this.state.settingsOfProvider[providerName]
		const oldModelNames = models.map(m => m.modelName)

		const normalizedNames = normalizeAutodetectedModelNamesForProvider(providerName, autodetectedModelNames)
		const newModels = _modelsWithSwappedInNewModels({ providerName, existingModels: models, models: normalizedNames, type: 'autodetected', capabilitiesOfModel })
		// a local server is polled every 5 seconds: only a change is saved (and re-renders the settings)
		if (JSON.stringify(newModels) === JSON.stringify(models)) return
		this.setSettingOfProvider(providerName, 'models', newModels)

		// if the models changed, log it
		const new_names = newModels.map(m => m.modelName)
		if (!(oldModelNames.length === new_names.length
			&& oldModelNames.every((_, i) => oldModelNames[i] === new_names[i]))
		) {
			this._metricsService.capture('Autodetect Models', { providerName, newModels: newModels, ...logging })
		}
	}

	setDetectedModels(providerName: ProviderName, detectedModels_: DetectedModel[], shownModelNames?: readonly string[]) {
		const { models } = this.state.settingsOfProvider[providerName]
		// a default model stays a default one (a detected model by its name would replace it)
		const defaultModelNames: readonly string[] = defaultModelsOfProvider[builtinProviderNameOf(providerName)]
		const detectedModels = detectedModels_.filter(m => !defaultModelNames.includes(m.modelName))
		const capabilitiesOfModel = Object.fromEntries(detectedModels.map(m => [m.modelName, m.capabilities]))
		const newModels = _modelsWithSwappedInNewModels({ providerName, existingModels: models, models: detectedModels.map(m => m.modelName), type: 'autodetected', capabilitiesOfModel, hideNewModels: true, shownNewModels: shownModelNames })
		// every window refreshes them: only the first one with a change saves it
		if (JSON.stringify(newModels) === JSON.stringify(models)) return
		this.setSettingOfProvider(providerName, 'models', newModels)
	}

	toggleModelHidden(providerName: ProviderName, modelName: string) {


		const { models } = this.state.settingsOfProvider[providerName]
		const modelIdx = models.findIndex(m => m.modelName === modelName)
		if (modelIdx === -1) return
		const newIsHidden = !models[modelIdx].isHidden
		const newModels: VoidStatefulModelInfo[] = [
			...models.slice(0, modelIdx),
			{ ...models[modelIdx], isHidden: newIsHidden },
			...models.slice(modelIdx + 1, Infinity)
		]
		this.setSettingOfProvider(providerName, 'models', newModels)

		this._metricsService.capture('Toggle Model Hidden', { providerName, modelName, newIsHidden })

	}
	addModel(providerName: ProviderName, modelName: string) {
		const { models } = this.state.settingsOfProvider[providerName]
		const existingIdx = models.findIndex(m => m.modelName === modelName)
		if (existingIdx !== -1) return // if exists, do nothing
		const newModels = [
			...models,
			{ modelName, type: 'custom', isHidden: false } as const
		]
		this.setSettingOfProvider(providerName, 'models', newModels)

		this._metricsService.capture('Add Model', { providerName, modelName })

	}
	deleteModel(providerName: ProviderName, modelName: string): boolean {
		const { models } = this.state.settingsOfProvider[providerName]
		const delIdx = models.findIndex(m => m.modelName === modelName)
		if (delIdx === -1) return false
		const newModels = [
			...models.slice(0, delIdx), // delete the idx
			...models.slice(delIdx + 1, Infinity)
		]
		this.setSettingOfProvider(providerName, 'models', newModels)

		this._metricsService.capture('Delete Model', { providerName, modelName })

		return true
	}

	addOpenAICompatibleProvider = async (presetId?: OpenAICompatiblePresetId): Promise<AddedOpenAICompatibleProviderName> => {
		const { settingsOfProvider } = this.state
		const preset = presetOfId(presetId)
		const providerName = newAddedOpenAICompatibleProviderName(settingsOfProvider)
		const displayName = displayNameOfNewOpenAICompatibleProvider(settingsOfProvider, preset)
		this.state = _validatedModelState({ ...this.state, settingsOfProvider: settingsWithAddedOpenAICompatibleProvider(settingsOfProvider, providerName, displayName, preset) })
		await this._storeState()
		this._onDidChangeState.fire()
		this._metricsService.capture('Add OpenAI-Compatible Provider', { preset: preset?.id })
		return providerName
	}

	removeOpenAICompatibleProvider = async (providerName: 'openAICompatible' | AddedOpenAICompatibleProviderName): Promise<void> => {
		const chatSelectionBefore = this.state.modelSelectionOfFeature['Chat']
		this.state = _validatedModelState(stateWithoutOpenAICompatibleProvider(this.state, providerName))
		await this._storeState()
		this._onDidChangeState.fire()
		this._metricsService.capture('Remove OpenAI-Compatible Provider', {})
		// the chat's model may have been one of the provider's: the features synced to it follow
		if (chatSelectionBefore?.providerName === providerName) {
			if (this.state.globalSettings.syncApplyToChat) this._onUpdate_syncApplyToChat()
			if (this.state.globalSettings.syncSCMToChat) this._onUpdate_syncSCMToChat()
		}
	}

	// MCP Server State
	private _setMCPUserStateOfName = async (newStates: MCPUserStateOfName) => {
		const newState: VoidSettingsState = {
			...this.state,
			mcpUserStateOfName: {
				...this.state.mcpUserStateOfName,
				...newStates
			}
		};
		this.state = _validatedModelState(newState);
		await this._storeState();
		this._onDidChangeState.fire();
		this._metricsService.capture('Set MCP Server States', { newStates });
	}

	addMCPUserStateOfNames = async (newMCPStates: MCPUserStateOfName) => {
		const { mcpUserStateOfName: mcpServerStates } = this.state
		const newMCPServerStates = {
			...mcpServerStates,
			...newMCPStates,
		}
		await this._setMCPUserStateOfName(newMCPServerStates)
		this._metricsService.capture('Add MCP Servers', { servers: Object.keys(newMCPStates).join(', ') });
	}

	removeMCPUserStateOfNames = async (serverNames: string[]) => {
		const { mcpUserStateOfName: mcpServerStates } = this.state
		const newMCPServerStates = {
			...mcpServerStates,
		}
		serverNames.forEach(serverName => {
			if (serverName in newMCPServerStates) {
				delete newMCPServerStates[serverName]
			}
		})
		await this._setMCPUserStateOfName(newMCPServerStates)
		this._metricsService.capture('Remove MCP Servers', { servers: serverNames.join(', ') });
	}

	setMCPServerState = async (serverName: string, state: MCPUserState) => {
		const { mcpUserStateOfName } = this.state
		const newMCPServerStates = {
			...mcpUserStateOfName,
			[serverName]: state,
		}
		await this._setMCPUserStateOfName(newMCPServerStates)
		this._metricsService.capture('Update MCP Server State', { serverName, state });
	}

}


registerSingleton(IVoidSettingsService, VoidSettingsService, InstantiationType.Eager);
