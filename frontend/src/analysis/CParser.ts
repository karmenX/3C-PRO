import { FeatureExtractor } from './FeatureExtractor';
import * as path from 'node:path';

import TreeSitter = require('web-tree-sitter');

import type { Parser, Tree } from 'web-tree-sitter';

const {
    Language,
    LANGUAGE_VERSION,
    MIN_COMPATIBLE_VERSION
} = TreeSitter;

export class CParser {
    private readonly featureExtractor = new FeatureExtractor();

    private parser: Parser | undefined;

    private initializationPromise: Promise<void> | undefined;

    private disposed = false;

    constructor(
        private readonly wasmDirectory: string
    ) {}

    public async initialize(): Promise<void> {

        if (this.disposed) {
            throw new Error('CParser has been disposed.');
        }

        if (this.parser) {
            return;
        }

        if (!this.initializationPromise) {

            this.initializationPromise =
                this.initializeInternal().catch(
                    (error: unknown) => {
                        this.initializationPromise = undefined;
                        throw error;
                    }
                );
        }

        await this.initializationPromise;
    }

    private async initializeInternal(): Promise<void> {

        // Initialize the Tree-sitter WASM runtime
        await TreeSitter.Parser.init({
            locateFile: (fileName: string) =>
                path.join(this.wasmDirectory, fileName)
        });

        // Resolve the C grammar WASM path
        const grammarPath = path.join(
            this.wasmDirectory,
            'tree-sitter-c.wasm'
        );

        // Load the C language grammar
        const language = await Language.load(grammarPath);

        // Verify grammar ABI compatibility
        const grammarAbi = language.abiVersion;

        if (
            grammarAbi < MIN_COMPATIBLE_VERSION ||
            grammarAbi > LANGUAGE_VERSION
        ) {
            throw new Error(
                `Incompatible C grammar ABI: ${grammarAbi}. ` +
                `Supported range: ${MIN_COMPATIBLE_VERSION}` +
                `-${LANGUAGE_VERSION}.`
            );
        }

        if (this.disposed) {
            throw new Error('CParser was disposed during initialization.');
        }

        // Create and configure the parser
        const parser = new TreeSitter.Parser();

        try {
            parser.setLanguage(language);
            this.parser = parser;
        } catch (error: unknown) {
            parser.delete();
            throw error;
        }
    }

    public parse(sourceCode: string): Tree {

        if (this.disposed) {
            throw new Error('CParser has been disposed.');
        }

        if (!this.parser) {
            throw new Error('CParser has not been initialized.');
        }

        const tree = this.parser.parse(sourceCode);

        if (!tree) {
            throw new Error('Failed to generate C syntax tree.');
        }

        return tree;
    }

    // Tree-sitter rows are zero-based, just like VS Code lines.
    public findFunctions(sourceCode: string) {
        const tree = this.parse(sourceCode);
        try {
            const functions = [];
            for (const node of tree.rootNode.descendantsOfType('function_definition')) {
                if (node.hasError) {
                    continue;
                }

                // Follow the declarator, avoiding identifiers inside parameters.
                let name = node.childForFieldName('declarator');
                while (name && name.type !== 'identifier') {
                    name = name.childForFieldName('declarator')
                        ?? (name.type === 'parenthesized_declarator' ? name.firstNamedChild : null);
                }
                if (name) {
                    functions.push({
                        functionName: name.text,
                        startLine: node.startPosition.row,
                        endLine: node.endPosition.row,
                        startOffset: node.startIndex,
                        code: node.text,
                        features: this.featureExtractor.extract(node)
                    });
                }
            }
            return functions;
        } finally {
            tree.delete();
        }
    }

    public isInitialized(): boolean {
        return this.parser !== undefined && !this.disposed;
    }

    public dispose(): void {

        if (this.disposed) {
            return;
        }

        this.disposed = true;

        this.parser?.delete();
        this.parser = undefined;
        this.initializationPromise = undefined;
    }
}
