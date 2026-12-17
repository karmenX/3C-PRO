
import * as vscode from 'vscode';

import { ExtensionController } from './application/ExtensionController';

export function activate(
    context: vscode.ExtensionContext
): void {

    console.log('[3C-PRO] Extension activated.');

    const extensionController =
        new ExtensionController();
    extensionController.registerCommands(context);
}

export function deactivate(): void {

    console.log('[3C-PRO] Extension deactivated.');
}
