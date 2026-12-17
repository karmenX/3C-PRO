import * as vscode from 'vscode';

export class NotificationManager {

    private readonly prefix = '3C-PRO';

    public showInformation(message: string): void {
        void vscode.window.showInformationMessage(
            this.formatMessage(message)
        );
    }

    public showWarning(message: string): void {
        void vscode.window.showWarningMessage(
            this.formatMessage(message)
        );
    }

    public showError(message: string): void {
        void vscode.window.showErrorMessage(
            this.formatMessage(message)
        );
    }

    private formatMessage(message: string): string {
        return `${this.prefix}: ${message}`;
    }
}