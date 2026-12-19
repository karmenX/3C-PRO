
import * as vscode from 'vscode';

import { ConfigurationManager } from '../infrastructure/ConfigurationManager';
import { ComplexityLevel } from '../models/ComplexityLevel';

import type {
    DocumentAnalysisResult
} from '../models/DocumentAnalysisResult';

export class DecorationManager implements vscode.Disposable {

    private readonly analysisResults =
        new Map<string, DocumentAnalysisResult>();

    private readonly lowDecoration =
        this.createDecoration('#4CAF50');

    private readonly mediumDecoration =
        this.createDecoration('#E5B94E');

    private readonly highDecoration =
        this.createDecoration('#EF5350');

    private readonly unknownDecoration =
        this.createDecoration('#808080');

    constructor(
        private readonly configurationManager: ConfigurationManager
    ) {}

    private createDecoration(
        color: string
    ): vscode.TextEditorDecorationType {

        return vscode.window.createTextEditorDecorationType({
            isWholeLine: true,

            borderWidth: '0 0 0 3px',

            borderStyle: 'solid',

            borderColor: color,

            overviewRulerColor: color,

            overviewRulerLane:
                vscode.OverviewRulerLane.Right,

            rangeBehavior:
                vscode.DecorationRangeBehavior.ClosedClosed
        });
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

    public applyDecorations(
        editor: vscode.TextEditor
    ): void {

        const document = editor.document;

        const configuration =
            this.configurationManager.getConfiguration(
                document.uri
            );

        if (
            document.languageId !== 'c' ||
            !configuration.enabled ||
            !configuration.showDecorations
        ) {
            this.clearEditorDecorations(editor);
            return;
        }

        const result =
            this.analysisResults.get(
                document.uri.toString()
            );

        if (
            !result ||
            result.documentVersion !== document.version
        ) {
            this.clearEditorDecorations(editor);
            return;
        }

        const low: vscode.DecorationOptions[] = [];

        const medium: vscode.DecorationOptions[] = [];

        const high: vscode.DecorationOptions[] = [];

        const unknown: vscode.DecorationOptions[] = [];

        for (const functionResult of result.functions) {

            const { startLine, endLine } = functionResult;

            if (
                !Number.isInteger(startLine) ||
                !Number.isInteger(endLine) ||
                startLine < 0 ||
                endLine < startLine ||
                endLine >= document.lineCount
            ) {
                continue;
            }

            const range = new vscode.Range(
                startLine,
                0,
                endLine,
                document.lineAt(endLine).text.length
            );

            const level =
                functionResult.complexityLevel ??
                ComplexityLevel.Unknown;

            const hoverMessage = new vscode.MarkdownString();

            hoverMessage.appendText(
                `Function: ${functionResult.functionName}`
            );

            hoverMessage.appendMarkdown('\n\n');

            hoverMessage.appendText(
                `Complexity score: ${functionResult.complexityScore}`
            );

            hoverMessage.appendMarkdown('\n\n');

            hoverMessage.appendText(
                `Complexity level: ${level}`
            );

            const decoration: vscode.DecorationOptions = {
                range,
                hoverMessage
            };

            switch (level) {

                case ComplexityLevel.Low:
                    low.push(decoration);
                    break;

                case ComplexityLevel.Medium:
                    medium.push(decoration);
                    break;

                case ComplexityLevel.High:
                    high.push(decoration);
                    break;

                default:
                    unknown.push(decoration);
                    break;
            }
        }

        editor.setDecorations(
            this.lowDecoration,
            low
        );

        editor.setDecorations(
            this.mediumDecoration,
            medium
        );

        editor.setDecorations(
            this.highDecoration,
            high
        );

        editor.setDecorations(
            this.unknownDecoration,
            unknown
        );
    }

    public clearEditorDecorations(
        editor: vscode.TextEditor
    ): void {

        editor.setDecorations(
            this.lowDecoration,
            []
        );

        editor.setDecorations(
            this.mediumDecoration,
            []
        );

        editor.setDecorations(
            this.highDecoration,
            []
        );

        editor.setDecorations(
            this.unknownDecoration,
            []
        );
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

        for (const editor of vscode.window.visibleTextEditors) {

            this.applyDecorations(editor);
        }
    }

    public dispose(): void {

        this.analysisResults.clear();

        this.lowDecoration.dispose();

        this.mediumDecoration.dispose();

        this.highDecoration.dispose();

        this.unknownDecoration.dispose();
    }
}
