import * as vscode from 'vscode';

/** @typedef {import('../models/DocumentAnalysisResult').DocumentAnalysisResult} DocumentAnalysisResult */

export class ComplexityCodeLensProvider {

    /** @private @readonly @type {Map<string, DocumentAnalysisResult>} */
    analysisResults = new Map();

    /** @private @readonly @type {vscode.EventEmitter<void>} */
    changeEmitter = new vscode.EventEmitter();

    /** @readonly */
    onDidChangeCodeLenses =
        this.changeEmitter.event;

    /** @param {import('../infrastructure/ConfigurationManager').ConfigurationManager} configurationManager */
    constructor(configurationManager) {
        this.configurationManager = configurationManager;
    }

    /** @private @readonly */
    moreKind = vscode.CodeActionKind.Empty.append('threecpro.more');

    /** @private @readonly */
    actions = vscode.languages.registerCodeActionsProvider(
        { language: 'c' },
        {
            provideCodeActions: (document, range, context) => {
                // Keep these actions out of unrelated Quick Fix menus.
                if (context.only?.value !== this.moreKind.value) {
                    return [];
                }
                const uri = document.uri.toString();
                const result = this.analysisResults.get(uri);
                if (!result || result.documentVersion !== document.version) {
                    return [];
                }
                const fn = result.functions.find(item => item.startLine === range.start.line);
                if (!fn) {
                    return [];
                }
                return ['See detailed report', 'Give Feedback'].map(title => {
                    const item = new vscode.CodeAction(title, this.moreKind);
                    item.command = {
                        title,
                        command: '3c-pro.functionMenu',
                        arguments: [uri, document.version, fn.functionId, title]
                    };
                    return item;
                });
            }
        },
        { providedCodeActionKinds: [this.moreKind] }
    );

    /** @private @readonly */
    menu = vscode.commands.registerCommand(
        '3c-pro.functionMenu',
        /**
         * @param {string} uri
         * @param {number} version
         * @param {string} id
         * @param {string} action
         */
        (uri, version, id, action) => {
            const result = this.analysisResults.get(uri);
            const fn = result?.functions.find(item => item.functionId === id);
            if (!fn || !result || result.documentVersion !== version) {
                return;
            }

            if (action === 'More') {
                const editor = vscode.window.activeTextEditor;
                if (!editor || editor.document.uri.toString() !== uri ||
                    editor.document.version !== version) {
                    return;
                }
                // The first CodeLens and the native menu share the indentation edge.
                const line = editor.document.lineAt(fn.startLine);
                const anchor = new vscode.Position(fn.startLine, line.firstNonWhitespaceCharacterIndex);
                editor.selection = new vscode.Selection(anchor, anchor);
                return vscode.commands.executeCommand('editor.action.codeAction', {
                    kind: this.moreKind.value,
                    apply: 'never'
                });
            } else {
                void vscode.window.showInformationMessage(
                    `${action} for ${fn.functionName} is not connected yet.`
                );
            }
        }
    );

    /**
     * @param {vscode.TextDocument} document
     * @param {vscode.CancellationToken} token
     * @returns {vscode.CodeLens[]}
     */
    provideCodeLenses(document, token) {

        if (token.isCancellationRequested) {
            return [];
        }

        if (document.languageId !== 'c') {
            return [];
        }

        const configuration =
            this.configurationManager.getConfiguration(
                document.uri
            );

        if (
            !configuration.enabled ||
            !configuration.showCodeLens
        ) {
            return [];
        }

        const result =
            this.analysisResults.get(
                document.uri.toString()
            );

        if (!result) {
            return [];
        }

        if (
            result.documentVersion !== document.version
        ) {
            return [];
        }

        /** @type {vscode.CodeLens[]} */
        const codeLenses = [];

        for (const functionResult of result.functions) {

            if (token.isCancellationRequested) {
                return [];
            }

            if (
                !Number.isInteger(functionResult.startLine) ||
                functionResult.startLine < 0 ||
                functionResult.startLine >= document.lineCount
            ) {
                continue;
            }

            const range = new vscode.Range(
                functionResult.startLine,
                0,
                functionResult.startLine,
                0
            );

            const isMock = 'model' in functionResult &&
                /mock/i.test(String(functionResult.model));
            const score = functionResult.complexityScore;
            const indicator = score <= 3 ? '🟢' : score <= 7 ? '🟠' : '🔴';
            const id = functionResult.functionId;
            /** @param {string} action @param {string} [title] */
            const button = (action, title = action) => new vscode.CodeLens(range, {
                title,
                tooltip: `${action} · ${functionResult.functionName}`,
                command: '3c-pro.functionMenu',
                arguments: [result.documentUri, result.documentVersion, id, action]
            });

            codeLenses.push(
                button('More', 'More $(chevron-down)'),
                new vscode.CodeLens(range, {
                    title: `${indicator} Complexity: ${score}/10${isMock ? ' (mock)' : ''}`,
                    command: ''
                }),
                button('Refactor', '$(tools) Refactor')
            );
        }

        return codeLenses;
    }

    /** @param {DocumentAnalysisResult} result */
    updateResults(result) {

        this.analysisResults.set(
            result.documentUri,
            result
        );

        this.refresh();
    }

    /** @param {vscode.Uri} documentUri */
    clearResults(documentUri) {

        this.analysisResults.delete(
            documentUri.toString()
        );

        this.refresh();
    }

    clearAllResults() {

        this.analysisResults.clear();

        this.refresh();
    }

    refresh() {
        this.changeEmitter.fire();
    }

    dispose() {

        this.analysisResults.clear();

        this.actions.dispose();
        this.menu.dispose();
        this.changeEmitter.dispose();
    }
}
