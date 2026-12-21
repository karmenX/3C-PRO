
import * as vscode from 'vscode';

import type { ComplexityCodeLensProvider } from '../presentation/ComplexityCodeLensProvider';
import { COMMANDS } from '../constants/commands';
import { ConfigurationManager } from '../infrastructure/ConfigurationManager';
import { ApiClient } from '../infrastructure/ApiClient';
import { NotificationManager } from '../presentation/NotificationManager';
import { ExtensionLogger } from '../infrastructure/ExtensionLogger';
import { CParser } from '../analysis/CParser';
import { EditorAdapter } from '../infrastructure/EditorAdapter';

interface CachedPrediction {
    code: string;
    mock: boolean;
    score: number;
    model: string;
    message: string;
}

export class ExtensionController {

    private readonly timers = new Map<vscode.TextDocument, ReturnType<typeof setTimeout>>();
    private readonly running = new Map<vscode.TextDocument, {
        version: number;
        task: Promise<void>;
    }>();

    // Last ML VM result per document and function; a function is re-sent only when its source changes.
    private readonly predictionCache = new Map<string, Map<string, CachedPrediction>>();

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

        const once = (run: () => Promise<void>) => {
            let running = false;
            return async () => {
                if (running) {
                    return;
                }
                running = true;
                try {
                    await run();
                } catch (error) {
                    this.logger.error(String(error));
                    this.notificationManager.showError('Command failed. See Output for details.');
                } finally {
                    running = false;
                }
            };
        };

        const testBackendConnectionCommand =
            vscode.commands.registerCommand(
                COMMANDS.TEST_BACKEND_CONNECTION,
                once(() => this.testBackendConnection())
            );

        const parseCurrentCFileCommand =
            vscode.commands.registerCommand(
                COMMANDS.PARSE_CURRENT_C_FILE,
                once(() => this.parseCurrentCFile())
            );

        context.subscriptions.push(
            testBackendConnectionCommand,
            parseCurrentCFileCommand
        );

        const settings = new ConfigurationManager();
        const schedule = (document = this.editorAdapter.getActiveDocument()): void => {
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
            this.predictionCache.clear();
        };

        context.subscriptions.push(
            this.editorAdapter.onDidChangeActiveEditor(() => schedule()),
            this.editorAdapter.onDidChangeDocument(event => {
                // Workspace edits also arrive while the comparison webview has focus.
                if (event.contentChanges.length) {
                    schedule(event.document);
                }
            }),
            this.editorAdapter.onDidCloseDocument(document => {
                this.predictionCache.delete(document.uri.toString());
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
        const uri = document.uri.toString();
        const cache = this.predictionCache.get(uri) ?? new Map<string, CachedPrediction>();
        this.predictionCache.set(uri, cache);
        const keys = new Set(functions.map(fn => fn.functionName));
        for (const name of cache.keys()) {
            if (!keys.has(name)) {
                cache.delete(name);
            }
        }

        // Never send source text to ML. Compare locally so even edits with
        // identical AST metrics trigger a new prediction for that function.
        const results = functions.map(fn => {
            const saved = cache.get(fn.functionName);
            const hit = saved?.code === fn.code ? saved : undefined;
            return {
                functionId: `${fn.startLine}:${fn.functionName}`,
                functionName: fn.functionName,
                startLine: fn.startLine,
                endLine: fn.endLine,
                complexityScore: hit?.score ?? 0,
                model: hit?.model,
                message: hit?.message,
                mock: hit?.mock,
                pending: !hit,
                unavailable: false
            };
        });
        const publish = () => this.codeLensProvider.updateResults({
            documentUri: uri,
            documentVersion: version,
            functions: results
        });
        publish();

        for (const [index, fn] of functions.entries()) {
            const result = results[index];
            if (!result.pending) {
                continue;
            }
            if (!current()) {
                return;
            }
            try {
                const prediction = await this.apiClient.predictComplexity(fn.features);
                if (!current()) {
                    return;
                }
                cache.set(fn.functionName, {
                    code: fn.code,
                    score: prediction.score,
                    model: prediction.active_model,
                    message: prediction.message,
                    mock: prediction.mock
                });
                result.complexityScore = prediction.score;
                result.model = prediction.active_model;
                result.message = prediction.message;
                result.mock = prediction.mock;
                result.pending = false;
                this.logger.info(`${fn.functionName}: ${prediction.score}/10 [${prediction.active_model}]`);
            } catch (error) {
                if (!current()) {
                    return;
                }
                this.logger.warning(`Prediction unavailable (${String(error)}).`);
                for (const item of results) {
                    if (item.pending) {
                        item.pending = false;
                        item.unavailable = true;
                    }
                }
                publish();
                return;
            }
            publish();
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

            if (document.isClosed) {
                return;
            }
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
