/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FeatureName, featureNames, isFeatureNameDisabled, ModelSelection, modelSelectionsEqual, ProviderName, SettingsOfProvider, displayInfoOfProviderName } from '../../../../../../../workbench/contrib/void/common/voidSettingsTypes.js'
import { useSettingsState, useRefreshModelState, useAccessor, useLastAnswerOfLocalServers } from '../util/services.js'
import { _VoidSelectBox, VoidCustomDropdownBox } from '../util/inputs.js'
import { SelectBox } from '../../../../../../../base/browser/ui/selectBox/selectBox.js'
import { IconWarning } from '../sidebar-tsx/chatIcons.js'
import { VOID_OPEN_SETTINGS_ACTION_ID, VOID_TOGGLE_SETTINGS_ACTION_ID } from '../../../voidSettingsPane.js'
import { isNoLocalModelDetected, modelFilterOfFeatureName, ModelOption, shownModelOptionsOf } from '../../../../../../../workbench/contrib/void/common/voidSettingsService.js'
import { WarningBox } from './WarningBox.js'
import ErrorBoundary from '../sidebar-tsx/ErrorBoundary.js'
import { isFreeOpenRouterModel } from '../../../../../../../workbench/contrib/void/common/openRouterModels.js'

const isFree = (option: ModelOption) => isFreeOpenRouterModel(option.selection.providerName, option.selection.modelName)

// Kodia: under the model menus while Kodia detects local servers and finds no model on one (see isNoLocalModelDetected)
export const localServersDetectedNote = 'Kodia detects the local servers on your computer (Ollama, LM Studio, vLLM…): their models show here while one is running.'

const optionsEqual = (m1: ModelOption[], m2: ModelOption[]) => {
	if (m1.length !== m2.length) return false
	for (let i = 0; i < m1.length; i++) {
		if (!modelSelectionsEqual(m1[i].selection, m2[i].selection)) return false
	}
	return true
}

const ModelSelectBox = ({ options, featureName, className, footer }: { options: ModelOption[], featureName: FeatureName, className: string, footer?: ReactNode }) => {
	const accessor = useAccessor()
	const voidSettingsService = accessor.get('IVoidSettingsService')

	const selection = voidSettingsService.state.modelSelectionOfFeature[featureName]
	const selectedOption = selection ? voidSettingsService.state._modelOptions.find(v => modelSelectionsEqual(v.selection, selection))! : options[0]

	const onChangeOption = useCallback((newOption: ModelOption) => {
		voidSettingsService.setModelSelectionOfFeature(featureName, newOption.selection)
	}, [voidSettingsService, featureName])

	return <VoidCustomDropdownBox
		options={options}
		selectedOption={selectedOption}
		onChangeOption={onChangeOption}
		getOptionDisplayName={(option) => option.name}
		getOptionDropdownName={(option) => option.name}
		getOptionDropdownDetail={(option) => displayInfoOfProviderName(option.selection.providerName, voidSettingsService.state.settingsOfProvider).title}
		getOptionsEqual={(a, b) => optionsEqual([a], [b])}
		hasSeparatorBefore={(option, previousOption) => isFree(previousOption) && !isFree(option)}
		className={className}
		matchInputWidth={false}
		footer={footer}
	/>
}


const MemoizedModelDropdown = ({ featureName, className }: { featureName: FeatureName, className: string }) => {
	const settingsState = useSettingsState()
	const oldOptionsRef = useRef<ModelOption[]>([])
	const [memoizedOptions, setMemoizedOptions] = useState(oldOptionsRef.current)

	const { filter, emptyMessage } = modelFilterOfFeatureName[featureName]

	// the models of the local servers Kodia doesn't find running are hidden
	const lastAnswerOf = useLastAnswerOfLocalServers()
	const { autoRefreshModels } = settingsState.globalSettings

	useEffect(() => {
		const oldOptions = oldOptionsRef.current
		const options = shownModelOptionsOf(settingsState._modelOptions, autoRefreshModels, lastAnswerOf).filter((o) => filter(o.selection, { chatMode: settingsState.globalSettings.chatMode, overridesOfModel: settingsState.overridesOfModel }))
		// Kodia: OpenRouter's free models first, a line under them
		const newOptions = [...options.filter(isFree), ...options.filter(o => !isFree(o))]

		if (!optionsEqual(oldOptions, newOptions)) {
			setMemoizedOptions(newOptions)
		}
		oldOptionsRef.current = newOptions
	}, [settingsState._modelOptions, filter, autoRefreshModels, lastAnswerOf])

	const noLocalModelDetected = isNoLocalModelDetected(settingsState.settingsOfProvider, autoRefreshModels, lastAnswerOf)

	if (memoizedOptions.length === 0) { // Pretty sure this will never be reached unless filter is enabled
		// every model the feature could use is on a local server that isn't running
		const isLocalServerMissing = noLocalModelDetected && settingsState._modelOptions.some(o => filter(o.selection, { chatMode: settingsState.globalSettings.chatMode, overridesOfModel: settingsState.overridesOfModel }))
		return <WarningBox text={isLocalServerMissing ? 'Local server not running' : emptyMessage?.message || 'No models available'} />
	}

	return <ModelSelectBox featureName={featureName} options={memoizedOptions} className={className} footer={noLocalModelDetected ? localServersDetectedNote : undefined} />

}

export const ModelDropdown = ({ featureName, className }: { featureName: FeatureName, className: string }) => {
	const settingsState = useSettingsState()

	const accessor = useAccessor()
	const commandService = accessor.get('ICommandService')

	const openSettings = () => { commandService.executeCommand(VOID_OPEN_SETTINGS_ACTION_ID); };


	const { emptyMessage } = modelFilterOfFeatureName[featureName]

	const isDisabled = isFeatureNameDisabled(featureName, settingsState)
	if (isDisabled)
		return <WarningBox onClick={openSettings} text={
			emptyMessage && emptyMessage.priority === 'always' ? emptyMessage.message :
				isDisabled === 'needToEnableModel' ? 'Enable a model'
					: isDisabled === 'addModel' ? 'Add a model'
						: (isDisabled === 'addProvider' || isDisabled === 'notFilledIn' || isDisabled === 'providerNotAutoDetected') ? 'Provider required'
							: 'Provider required'
		} />

	return <ErrorBoundary>
		<MemoizedModelDropdown featureName={featureName} className={className} />
	</ErrorBoundary>
}
