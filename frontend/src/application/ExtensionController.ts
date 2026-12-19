
import * as vscode from 'vscode';

import { COMMANDS } from '../constants/commands';
import { ApiClient } from '../infrastructure/ApiClient';
import { NotificationManager } from '../presentation/NotificationManager';
import { ExtensionLogger } from '../infrastructure/ExtensionLogger';
import { CParser } from '../analysis/CParser';
import { EditorAdapter } from '../infrastructure/EditorAdapter';

export class ExtensionController {

    constructor(
        private readonly apiClient: ApiClient,
        private readonly notificationManager: NotificationManager,
        private readonly cParser: CParser,
        private readonly logger: ExtensionLogger,
        private readonly editorAdapter: EditorAdapter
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

                this.logger.info(
                    `Syntax tree:\n${tree.rootNode.toString()}`
                );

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
