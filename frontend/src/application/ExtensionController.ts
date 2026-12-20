import * as vscode from 'vscode';
import { COMMANDS } from '../constants/commands';
import { ApiClient } from '../infrastructure/ApiClient';
import { NotificationManager } from '../presentation/NotificationManager';

export class ExtensionController {

    constructor(
        private readonly apiClient: ApiClient,
        private readonly notificationManager: NotificationManager
    ) {}

    public registerCommands(
        context: vscode.ExtensionContext
    ): void {

        const testBackendConnectionCommand =
            vscode.commands.registerCommand(
                COMMANDS.TEST_BACKEND_CONNECTION,
                () => this.testBackendConnection()
            );

        context.subscriptions.push(
            testBackendConnectionCommand
        );
    }

    private async testBackendConnection(): Promise<void> {

        try {

            const response = await this.apiClient.checkHealth();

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
}