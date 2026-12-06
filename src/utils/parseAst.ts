import { parse, parseAsync } from '../../native';
import type {
	CodeEditorParseResult,
	DeserializeAst,
	DeserializeLazyAst,
	ParseAst,
	ParseAstAsync,
	ParseLazyAst,
	ParseLazyAstAsync,
	ParseOptionsWithCodeEditor
} from '../rollup/types';
import { getAstPosition } from './bufferInventory';
import { deserializeAstBuffer } from './bufferToAst';
import { deserializeLazyAstBuffer } from './bufferToLazyAst';
import { createCodeEditor } from './codeEditor';
import type { AstBuffer } from './getAstBuffer';
import { getAstBuffer } from './getAstBuffer';

export { serializeAst } from './astToBuffer';
export { parseAndWalk } from './parseAndWalk';

interface ParsedBuffer {
	astBuffer: AstBuffer;
	withCodeEditor: boolean;
}

export const deserializeAst: DeserializeAst = buffer => {
	const astBuffer = getAstBuffer(buffer);
	return deserializeAstBuffer(astBuffer, getAstPosition(astBuffer));
};

export const deserializeLazyAst: DeserializeLazyAst = buffer => {
	const astBuffer = getAstBuffer(buffer);
	return deserializeLazyAstBuffer(astBuffer, getAstPosition(astBuffer));
};

// A code editor needs both the sourcemap locations and the scope tree.
const parseBuffer = (input: string, options: ParseOptionsWithCodeEditor): ParsedBuffer => {
	const { allowReturnOutsideFunction = false, codeEditor = false, jsx = false } = options;
	return {
		astBuffer: getAstBuffer(parse(input, allowReturnOutsideFunction, jsx, codeEditor, codeEditor)),
		withCodeEditor: codeEditor
	};
};

const parseBufferAsync = async (
	input: string,
	options: ParseOptionsWithCodeEditor
): Promise<ParsedBuffer> => {
	const { allowReturnOutsideFunction = false, codeEditor = false, jsx = false } = options;
	return {
		astBuffer: getAstBuffer(
			await parseAsync(input, allowReturnOutsideFunction, jsx, codeEditor, codeEditor)
		),
		withCodeEditor: codeEditor
	};
};

function createParseResult<Ast>(
	input: string,
	astBuffer: AstBuffer,
	node: Ast,
	withCodeEditor: boolean,
	getScopesDefault: () => boolean
): Ast | CodeEditorParseResult<Ast> {
	return withCodeEditor
		? { ast: node, codeEditor: createCodeEditor(input, astBuffer, getScopesDefault()) }
		: node;
}

const deserializeAstWithPosition = (astBuffer: AstBuffer) =>
	deserializeAstBuffer(astBuffer, getAstPosition(astBuffer));

const deserializeLazyAstWithPosition = (astBuffer: AstBuffer) =>
	deserializeLazyAstBuffer(astBuffer, getAstPosition(astBuffer));

export const createParseAst = (getScopesDefault: () => boolean): ParseAst =>
	((input: string, options: ParseOptionsWithCodeEditor = {}) => {
		const { astBuffer, withCodeEditor } = parseBuffer(input, options);
		return createParseResult(
			input,
			astBuffer,
			deserializeAstWithPosition(astBuffer),
			withCodeEditor,
			getScopesDefault
		);
	}) as ParseAst;

const createParseAstAsync = (getScopesDefault: () => boolean): ParseAstAsync =>
	(async (input: string, options: ParseOptionsWithCodeEditor = {}) => {
		const { astBuffer, withCodeEditor } = await parseBufferAsync(input, options);
		return createParseResult(
			input,
			astBuffer,
			deserializeAstWithPosition(astBuffer),
			withCodeEditor,
			getScopesDefault
		);
	}) as ParseAstAsync;

const createParseLazyAst = (getScopesDefault: () => boolean): ParseLazyAst =>
	((input: string, options: ParseOptionsWithCodeEditor = {}) => {
		const { astBuffer, withCodeEditor } = parseBuffer(input, options);
		return createParseResult(
			input,
			astBuffer,
			deserializeLazyAstWithPosition(astBuffer),
			withCodeEditor,
			getScopesDefault
		);
	}) as ParseLazyAst;

const createParseLazyAstAsync = (getScopesDefault: () => boolean): ParseLazyAstAsync =>
	(async (input: string, options: ParseOptionsWithCodeEditor = {}) => {
		const { astBuffer, withCodeEditor } = await parseBufferAsync(input, options);
		return createParseResult(
			input,
			astBuffer,
			deserializeLazyAstWithPosition(astBuffer),
			withCodeEditor,
			getScopesDefault
		);
	}) as ParseLazyAstAsync;

export const parseAst = createParseAst(() => false);
export const parseAstAsync = createParseAstAsync(() => false);
export const parseLazyAst = createParseLazyAst(() => false);
export const parseLazyAstAsync = createParseLazyAstAsync(() => false);
