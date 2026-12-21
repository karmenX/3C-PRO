
import * as vscode from 'vscode';

import type { ComplexityCodeLensProvider } from '../presentation/ComplexityCodeLensProvider';
import { COMMANDS } from '../constants/commands';
import { ConfigurationManager } from '../infrastructure/ConfigurationManager';
import { ApiClient } from '../infrastructure/ApiClient';
import { NotificationManager } from '../presentation/NotificationManager';
import { ExtensionLogger } from '../infrastructure/ExtensionLogger';
import { CParser } from '../analysis/CParser';
import { EditorAdapter } from '../infrastructure/EditorAdapter';

export class ExtensionController {

    private readonly timers = new Map<vscode.TextDocument, ReturnType<typeof setTimeout>>();
    private readonly running = new Map<vscode.TextDocument, {
        version: number;
        task: Promise<void>;
    }>();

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
        const schedule = (): void => {
            const document = this.editorAdapter.getActiveDocument();
            if (!document || !this.editorAdapter.isCDocument(document)) {
                return;
            }
            const config = settings.getConfiguration(document.uri);
            this.cancelTimer(document);
            const version = document.version;
            if (!config.enabled || !config.autoAnalysis ||
                this.running.get(document)?.version === version) {
                return;
            }
            const timer = setTimeout(() => {
                this.timers.delete(document);
                if (!document.isClosed && document.version === version) {
                    void this.analyze(document).catch(error => this.logger.error(String(error)));
                }
            }, config.debounceDelay);
            this.timers.set(document, timer);
        };

        const reset = (): void => {
            for (const timer of this.timers.values()) {
                clearTimeout(timer);
            }
            this.timers.clear();
            this.running.clear();
        };

        context.subscriptions.push(
            this.editorAdapter.onDidChangeActiveEditor(schedule),
            this.editorAdapter.onDidChangeDocument(event => {
                if (event.contentChanges.length &&
                    event.document === this.editorAdapter.getActiveDocument()) {
                    schedule();
                }
            }),
            this.editorAdapter.onDidCloseDocument(document => {
                this.cancelTimer(document);
                this.running.delete(document);
            }),
            settings.onDidChangeConfiguration(() => {
                reset();
                schedule();
            }),
            new vscode.Disposable(reset)
        );
        schedule();
    }

    private cancelTimer(document: vscode.TextDocument): void {
        clearTimeout(this.timers.get(document));
        this.timers.delete(document);
    }

    // Focus changes do not invalidate a document. Edits and closure do.
    private analyze(document: vscode.TextDocument): Promise<void> {
        this.cancelTimer(document);
        const version = document.version;
        const existing = this.running.get(document);
        if (existing?.version === version) {
            return existing.task;
        }

        const current = (): boolean => !document.isClosed && document.version === version &&
            this.running.get(document)?.task === task;
        const task: Promise<void> = this.cParser.initialize().then(async () => {
            if (current()) {
                await this.logFunctions(document, current);
            }
        }).finally(() => {
            if (this.running.get(document)?.task === task) {
                this.running.delete(document);
            }
        });
        this.running.set(document, { version, task });
        return task;
    }

    private async logFunctions(
        document: vscode.TextDocument,
        current: () => boolean
    ): Promise<void> {
        const version = document.version;
        const functions = this.cParser.findFunctions(
            this.editorAdapter.getSourceCode(document)
        );
        this.logger.info(`Detected functions: ${functions.length}`);
        const results = [];
        this.codeLensProvider.clearResults(document.uri);
        for (const fn of functions) {
            if (!current()) {
                return;
            }
            this.logger.info(`Requesting score for ${fn.functionName} (POST /api/predictions)`);
            let prediction;
            try {
                prediction = await this.apiClient.predictComplexity(fn.features);
            } catch (error) {
                if (current()) {
                    this.logger.warning(`Prediction failed for ${fn.functionName}: ${String(error)}`);
                    vscode.window.setStatusBarMessage('3C-PRO: Prediction unavailable. See Output.', 5000);
                }
                return;
            }
            if (!current()) {
                return;
            }
            const { score, active_model: model } = prediction;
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
            this.codeLensProvider.updateResults({
                documentUri: document.uri.toString(),
                documentVersion: version,
                functions: results.slice()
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

                const version = document.version;
                await this.analyze(document);
                if (document.isClosed || document.version !== version) {
                    return;
                }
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
