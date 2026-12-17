
import * as vscode from 'vscode';

import { COMMANDS } from '../constants/commands';

export class ExtensionController {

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

    private testBackendConnection(): void {

        void vscode.window.showInformationMessage(
            '3C-PRO: Backend connection test initialized.'
        );
    }
}
