import * as vscode from 'vscode';

export class NotificationManager {

    /** @private @readonly */
    prefix = '3C-PRO';

    /** @param {string} message */
    showInformation(message) {
        void vscode.window.showInformationMessage(
            this.formatMessage(message)
        );
    }

    /** @param {string} message */
    showWarning(message) {
        void vscode.window.showWarningMessage(
            this.formatMessage(message)
        );
    }

    /** @param {string} message */
    showError(message) {
        void vscode.window.showErrorMessage(
            this.formatMessage(message)
        );
    }

    /**
     * @private
     * @param {string} message
     * @returns {string}
     */
    formatMessage(message) {
        return `${this.prefix}: ${message}`;
    }
}
