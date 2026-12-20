import * as vscode from 'vscode';

import { ComplexityLevel } from '../models/ComplexityLevel';

/** @typedef {import('../models/DocumentAnalysisResult').DocumentAnalysisResult} DocumentAnalysisResult */

export class DecorationManager {

    /** @private @readonly @type {Map<string, DocumentAnalysisResult>} */
    analysisResults = new Map();

    /** @private @readonly */
    lowDecoration =
        this.createDecoration('#4CAF50');

    /** @private @readonly */
    mediumDecoration =
        this.createDecoration('#E5B94E');

    /** @private @readonly */
    highDecoration =
        this.createDecoration('#EF5350');

    /** @private @readonly */
    unknownDecoration =
        this.createDecoration('#808080');

    /** @param {import('../infrastructure/ConfigurationManager').ConfigurationManager} configurationManager */
    constructor(configurationManager) {
        this.configurationManager = configurationManager;
    }

    /**
     * @private
     * @param {string} color
     * @returns {vscode.TextEditorDecorationType}
     */
    createDecoration(color) {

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

    /** @param {DocumentAnalysisResult} result */
    updateResults(result) {

        this.analysisResults.set(
            result.documentUri,
            result
        );

        this.refresh();
    }

    /** @param {vscode.TextEditor} editor */
    applyDecorations(editor) {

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

        /** @type {vscode.DecorationOptions[]} */
        const low = [];

        /** @type {vscode.DecorationOptions[]} */
        const medium = [];

        /** @type {vscode.DecorationOptions[]} */
        const high = [];

        /** @type {vscode.DecorationOptions[]} */
        const unknown = [];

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

            /** @type {vscode.DecorationOptions} */
            const decoration = {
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

    /** @param {vscode.TextEditor} editor */
    clearEditorDecorations(editor) {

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

        for (const editor of vscode.window.visibleTextEditors) {

            this.applyDecorations(editor);
        }
    }

    dispose() {

        this.analysisResults.clear();

        this.lowDecoration.dispose();

        this.mediumDecoration.dispose();

        this.highDecoration.dispose();

        this.unknownDecoration.dispose();
    }
}
