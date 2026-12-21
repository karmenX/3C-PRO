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

    /** @type {((document: vscode.TextDocument, id: string) => void) | undefined} */
    onRefactor;

    /** @private */
    menuOpen = false;

    /** @private @readonly */
    more = vscode.commands.registerCommand('3c-pro.functionMenu', async () => {
        if (this.menuOpen) {
            return;
        }
        this.menuOpen = true;
        try {
            const choice = await vscode.window.showQuickPick(
                ['See Detailed Report', 'Give Feedback'],
                { title: '3C-PRO · More' }
            );
            if (choice) {
                void Promise.resolve(vscode.window.showInformationMessage(
                    `3C-PRO: “${choice}” is not available in this prototype yet.`
                )).catch(error => console.warn('3C-PRO notification failed', error));
            }
        } catch (error) {
            console.warn('3C-PRO menu unavailable', error);
        } finally {
            this.menuOpen = false;
        }
    });

    /** @private @readonly */
    refactor = vscode.commands.registerCommand(
        '3c-pro.refactorFunction',
        /** @param {string} uri @param {number} version @param {string} id */
        async (uri, version, id) => {
            try {
                const document = vscode.window.activeTextEditor?.document;
                const result = this.analysisResults.get(uri);
                if (!document || document.isClosed || document.languageId !== 'c' ||
                    document.uri.toString() !== uri || document.version !== version ||
                    !result || result.documentVersion !== version ||
                    !result.functions.some(fn => fn.functionId === id)) {
                    return;
                }
                const config = this.configurationManager.getConfiguration(document.uri);
                if (config.enabled && config.showCodeLens) {
                    await this.onRefactor?.(document, id);
                }
            } catch {
                void vscode.window.showWarningMessage('3C-PRO: Could not open Refactor. Run analysis again.');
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

            const score = functionResult.complexityScore;
            const indicator = score <= 3 ? '🟢' : score <= 7 ? '🟠' : '🔴';
            const id = functionResult.functionId;
            codeLenses.push(
                new vscode.CodeLens(range, {
                    title: 'More $(chevron-down)',
                    command: '3c-pro.functionMenu'
                }),
                new vscode.CodeLens(range, {
                    title: functionResult.pending
                        ? '$(sync~spin) Analyzing…'
                        : functionResult.unavailable
                            ? '⚠️ Prediction unavailable'
                            : `${indicator} Complexity: ${score}/10${functionResult.mock ? ' (Mock)' : ''}`,
                    tooltip: functionResult.message,
                    command: ''
                })
            );
            if (this.onRefactor) {
                codeLenses.push(new vscode.CodeLens(range, {
                    title: '$(tools) Refactor',
                    tooltip: `Refactor · ${functionResult.functionName}`,
                    command: '3c-pro.refactorFunction',
                    arguments: [result.documentUri, result.documentVersion, id]
                }));
            }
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

        this.more.dispose();
        this.refactor.dispose();
        this.changeEmitter.dispose();
    }
}
