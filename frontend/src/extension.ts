
import * as vscode from 'vscode';

import { ExtensionController } from './application/ExtensionController';
import { ApiClient } from './infrastructure/ApiClient';
import { NotificationManager } from './presentation/NotificationManager';
import { ExtensionLogger } from './infrastructure/ExtensionLogger';
import { CParser } from './analysis/CParser';

export function activate(
    context: vscode.ExtensionContext
): void {

    const logger = new ExtensionLogger();

    const apiClient = new ApiClient(
        'http://localhost:8080'
    );

    const notificationManager =
        new NotificationManager();

    const cParser = new CParser(
        context.asAbsolutePath('dist/wasm')
    );

    const extensionController =
        new ExtensionController(
            apiClient,
            notificationManager,
            cParser,
            logger
        );

    context.subscriptions.push(
        logger,
        cParser
    );

    extensionController.registerCommands(context);

    logger.info('Extension activated.');
}

export function deactivate(): void {
    console.log('[3C-PRO] Extension deactivated.');
}
