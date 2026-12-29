/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

// Kodia: the API keys other coding tools keep on this computer. A subscription's sign-in (Claude's, ChatGPT's) is not an API
// key: it only works through its own tool, so it is never read.

export type LocalKeyProvider = 'anthropic' | 'openAI' | 'mistral';

type LocalKeySource = {
	provider: LocalKeyProvider;
	envVar: string;
	/** The tool's file under the user's home, and how the key is read from its content. */
	file: string;
	read: (content: string) => unknown;
};

const jsonOf = (content: string) => {
	try { return JSON.parse(content); }
	catch { return undefined; }
};

/** A variable's value in a `.env` file. */
export const envFileValue = (content: string, name: string): string | undefined => {
	const line = new RegExp(`^[ \\t]*(?:export[ \\t]+)?${name}[ \\t]*=[ \\t]*(.*)$`, 'm').exec(content);
	const value = line?.[1].trim().replace(/^(['"])(.*)\1$/, '$2');
	return value || undefined;
};

export const localKeySources: readonly LocalKeySource[] = [
	// Claude Code
	{ provider: 'anthropic', envVar: 'ANTHROPIC_API_KEY', file: '.claude/settings.json', read: c => jsonOf(c)?.env?.ANTHROPIC_API_KEY },
	// Codex: null when it is signed in with a ChatGPT account
	{ provider: 'openAI', envVar: 'OPENAI_API_KEY', file: '.codex/auth.json', read: c => jsonOf(c)?.OPENAI_API_KEY },
	// Mistral Vibe
	{ provider: 'mistral', envVar: 'MISTRAL_API_KEY', file: '.vibe/.env', read: c => envFileValue(c, 'MISTRAL_API_KEY') },
];

/** The key of a source: the user's environment variable first, then the tool's file. */
export const localKeyOf = (source: LocalKeySource, env: { [name: string]: string | undefined }, content: string | undefined): string | undefined => {
	const found = env[source.envVar]?.trim() || (content === undefined ? undefined : source.read(content));
	return typeof found === 'string' && found.trim() ? found.trim() : undefined;
};
