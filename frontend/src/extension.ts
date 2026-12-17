
import * as vscode from 'vscode';

import { ExtensionController } from './application/ExtensionController';
import { ApiClient } from './infrastructure/ApiClient';
import { NotificationManager } from './presentation/NotificationManager';

export function activate(context: vscode.ExtensionContext): void {

    console.log('[3C-PRO] Extension activated.');

    const apiClient = new ApiClient(
        'http://localhost:8080'
    );

    const notificationManager = new NotificationManager();

    const extensionController = new ExtensionController(
        apiClient,
        notificationManager
    );

    extensionController.registerCommands(context);
}

export function deactivate(): void {
    console.log('[3C-PRO] Extension deactivated.');
}
