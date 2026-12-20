import * as vscode from 'vscode';

export class ExtensionLogger {

    constructor() {
        this.outputChannel =
            vscode.window.createOutputChannel('3C-PRO');
    }

    /** @param {string} message */
    info(message) {
        this.write('INFO', message);
    }

    /** @param {string} message */
    warning(message) {
        this.write('WARNING', message);
    }

    /** @param {string} message */
    error(message) {
        this.write('ERROR', message);
    }

    show() {
        this.outputChannel.show(true);
    }

    dispose() {
        this.outputChannel.dispose();
    }

    /**
     * @private
     * @param {string} level
     * @param {string} message
     */
    write(level, message) {

        const timestamp = new Date().toISOString();

        this.outputChannel.appendLine(
            `[${timestamp}] [${level}] ${message}`
        );
    }
}
