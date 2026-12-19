
import * as vscode from 'vscode';

export class ExtensionLogger {

    private readonly outputChannel: vscode.OutputChannel;

    constructor() {
        this.outputChannel =
            vscode.window.createOutputChannel('3C-PRO');
    }

    public info(message: string): void {
        this.write('INFO', message);
    }

    public warning(message: string): void {
        this.write('WARNING', message);
    }

    public error(message: string): void {
        this.write('ERROR', message);
    }

    public show(): void {
        this.outputChannel.show(true);
    }

    public dispose(): void {
        this.outputChannel.dispose();
    }

    private write(
        level: string,
        message: string
    ): void {

        const timestamp = new Date().toISOString();

        this.outputChannel.appendLine(
            `[${timestamp}] [${level}] ${message}`
        );
    }
}
