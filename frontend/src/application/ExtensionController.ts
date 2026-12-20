
import * as vscode from 'vscode';

import type { ComplexityCodeLensProvider } from '../presentation/ComplexityCodeLensProvider';
import { COMMANDS } from '../constants/commands';
import { ConfigurationManager } from '../infrastructure/ConfigurationManager';
import { ApiClient } from '../infrastructure/ApiClient';
import { NotificationManager } from '../presentation/NotificationManager';
import { ExtensionLogger } from '../infrastructure/ExtensionLogger';
import type { CodeFeatures } from '../analysis/FeatureExtractor';
import { CParser } from '../analysis/CParser';
import { EditorAdapter } from '../infrastructure/EditorAdapter';

export class ExtensionController {

    private analysisId = 0;

    constructor(
        private readonly apiClient: ApiClient,
        private readonly notificationManager: NotificationManager,
        private readonly cParser: CParser,
        private readonly logger: ExtensionLogger,
        private readonly editorAdapter: EditorAdapter,
        private readonly codeLensProvider: ComplexityCodeLensProvider
    ) {}

    public registerCommands(
        context: vscode.ExtensionContext
    ): void {

        const testBackendConnectionCommand =
            vscode.commands.registerCommand(
                COMMANDS.TEST_BACKEND_CONNECTION,
                () => this.testBackendConnection()
            );

        const parseCurrentCFileCommand =
            vscode.commands.registerCommand(
                COMMANDS.PARSE_CURRENT_C_FILE,
                () => this.parseCurrentCFile()
            );

        context.subscriptions.push(
            testBackendConnectionCommand,
            parseCurrentCFileCommand
        );

        const settings = new ConfigurationManager();
        let timer: ReturnType<typeof setTimeout> | undefined;
        const schedule = (): void => {
            this.analysisId++;
            clearTimeout(timer);
            const document = this.editorAdapter.getActiveDocument();
            if (!document || !this.editorAdapter.isCDocument(document)) {
                return;
            }
            const config = settings.getConfiguration(document.uri);
            if (!config.enabled || !config.autoAnalysis) {
                return;
            }
            const version = document.version;
            timer = setTimeout(async () => {
                try {
                    await this.cParser.initialize();
                    if (!document.isClosed && document.version === version &&
                        this.editorAdapter.getActiveDocument() === document) {
                        await this.logFunctions(document);
                    }
                } catch (error) {
                    this.logger.error(String(error));
                }
            }, config.debounceDelay);
        };

        context.subscriptions.push(
            this.editorAdapter.onDidChangeActiveEditor(schedule),
            this.editorAdapter.onDidChangeDocument(event => {
                if (event.contentChanges.length &&
                    event.document === this.editorAdapter.getActiveDocument()) {
                    schedule();
                }
            }),
            settings.onDidChangeConfiguration(schedule),
            new vscode.Disposable(() => {
                this.analysisId++;
                clearTimeout(timer);
            })
        );
        schedule();
    }

    // Same deterministic weights as feature/backend's MockComplexityPredictor.
    private mockScore(f: CodeFeatures): number {
        const value = 1 + f.LOC * 0.04 + f.nesting_level * 0.55
            + f.if * 0.18 + f.else * 0.08 + f.for * 0.35 + f.while * 0.35
            + f.switch * 0.25 + f.and_or * 0.22 + f.ternary * 0.20
            + f.break * 0.18 + f.pointer * 0.35 + f.recursive * 0.85
            + f.no_of_parameters * 0.10;
        return Math.max(1, Math.min(10, Math.round(value)));
    }

    private async logFunctions(document: vscode.TextDocument): Promise<void> {
        const id = ++this.analysisId;
        const version = document.version;
        const current = () => id === this.analysisId && !document.isClosed &&
            document.version === version && this.editorAdapter.getActiveDocument() === document;
        const functions = this.cParser.findFunctions(
            this.editorAdapter.getSourceCode(document)
        );
        this.logger.info(`Detected functions: ${functions.length}`);
        const results = [];
        let offline = false;
        for (const fn of functions) {
            if (!current()) {
                return;
            }
            let score = this.mockScore(fn.features);
            let model = 'LOCAL MOCK';
            if (!offline) {
                try {
                    const prediction = await this.apiClient.predictComplexity(fn.features);
                    score = prediction.score;
                    model = prediction.active_model;
                } catch (error) {
                    if (!current()) {
                        return;
                    }
                    offline = true;
                    this.logger.warning(`Prediction unavailable (${String(error)}). Using local mock scores.`);
                }
            }
            if (!current()) {
                return;
            }
            results.push({
                functionId: `${fn.startLine}:${fn.functionName}`,
                functionName: fn.functionName,
                startLine: fn.startLine,
                endLine: fn.endLine,
                complexityScore: score,
                model
            });
            this.logger.info(
                `${fn.functionName} (lines ${fn.startLine + 1}-${fn.endLine + 1})` +
                ` — Complexity: ${score}/10 [${model}]`
            );
        }
        if (current()) {
            this.codeLensProvider.updateResults({
                documentUri: document.uri.toString(),
                documentVersion: version,
                functions: results
            });
        }
    }

    private async testBackendConnection(): Promise<void> {

        try {
            const response =
                await this.apiClient.checkHealth();

            this.notificationManager.showInformation(
                `Backend connection successful. ` +
                `Service: ${response.service}, ` +
                `Status: ${response.status}`
            );

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : 'An unexpected error occurred.';

            this.notificationManager.showError(
                `Backend connection failed: ${message}`
            );
        }
    }

    private async parseCurrentCFile(): Promise<void> {

        const editor =
            this.editorAdapter.getActiveEditor();

        if (!editor) {
            this.notificationManager.showWarning(
                'No active editor found.'
            );
            return;
        }

        const document = editor.document;

        if (!this.editorAdapter.isCDocument(document)) {
            this.notificationManager.showWarning(
                'The active document is not a C file.'
            );
            return;
        }

        try {
            this.logger.info('Initializing C parser.');

            await this.cParser.initialize();

            const sourceCode =
                this.editorAdapter.getSourceCode(document);

            this.logger.info('Parsing C document.');

            const startTime = performance.now();

            const tree = this.cParser.parse(sourceCode);

            try {
                const duration =
                    performance.now() - startTime;

                this.logger.info(
                    `Parsing completed in ${duration.toFixed(2)} ms.`
                );

                this.logger.info(
                    `Root node: ${tree.rootNode.type}`
                );

                this.logger.info(
                    `Syntax errors: ${tree.rootNode.hasError}`
                );

                this.logger.info(
                    `Named children: ${tree.rootNode.namedChildCount}`
                );

                await this.logFunctions(document);
                this.logger.show();

                if (tree.rootNode.hasError) {
                    this.notificationManager.showWarning(
                        'Parsing completed with syntax errors.'
                    );
                } else {
                    this.notificationManager.showInformation(
                        'C file parsed successfully.'
                    );
                }

            } finally {
                tree.delete();
            }

        } catch (error: unknown) {

            const message = error instanceof Error
                ? error.message
                : 'An unexpected error occurred.';

            this.logger.error(
                error instanceof Error
                    ? error.stack ?? error.message
                    : String(error)
            );

            this.notificationManager.showError(
                `C parsing failed: ${message}`
            );
        }
    }
}
