
import * as vscode from 'vscode';

import { ConfigurationManager } from '../infrastructure/ConfigurationManager';

import type {
    DocumentAnalysisResult
} from '../models/DocumentAnalysisResult';

export class ComplexityCodeLensProvider
    implements vscode.CodeLensProvider, vscode.Disposable {

    private readonly analysisResults =
        new Map<string, DocumentAnalysisResult>();

    private readonly changeEmitter =
        new vscode.EventEmitter<void>();

    public readonly onDidChangeCodeLenses =
        this.changeEmitter.event;

    constructor(
        private readonly configurationManager: ConfigurationManager
    ) {}

    public provideCodeLenses(
        document: vscode.TextDocument,
        token: vscode.CancellationToken
    ): vscode.CodeLens[] {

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

        const codeLenses: vscode.CodeLens[] = [];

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

            const scoreLens = new vscode.CodeLens(
                range,
                {
                    title:
                        `$(graph) Complexity: ${functionResult.complexityScore}`,
                    command: ''
                }
            );

            codeLenses.push(scoreLens);
        }

        return codeLenses;
    }

    public updateResults(
        result: DocumentAnalysisResult
    ): void {

        this.analysisResults.set(
            result.documentUri,
            result
        );

        this.refresh();
    }

    public clearResults(
        documentUri: vscode.Uri
    ): void {

        this.analysisResults.delete(
            documentUri.toString()
        );

        this.refresh();
    }

    public clearAllResults(): void {

        this.analysisResults.clear();

        this.refresh();
    }

    public refresh(): void {
        this.changeEmitter.fire();
    }

    public dispose(): void {

        this.analysisResults.clear();

        this.changeEmitter.dispose();
    }
}
