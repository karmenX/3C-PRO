
import * as vscode from 'vscode';

export class EditorAdapter {

    public getActiveEditor(): vscode.TextEditor | undefined {
        return vscode.window.activeTextEditor;
    }

    public getActiveDocument(): vscode.TextDocument | undefined {
        return this.getActiveEditor()?.document;
    }

    public isCDocument(
        document: vscode.TextDocument
    ): boolean {
        return document.languageId === 'c';
    }

    public getSourceCode(
        document: vscode.TextDocument
    ): string {
        return document.getText();
    }

    public getDocumentVersion(
        document: vscode.TextDocument
    ): number {
        return document.version;
    }

    public getDocumentUri(
        document: vscode.TextDocument
    ): vscode.Uri {
        return document.uri;
    }

    public getSelection(
        editor: vscode.TextEditor
    ): vscode.Selection {
        return editor.selection;
    }

    public getSelectedText(
        editor: vscode.TextEditor
    ): string {
        return editor.document.getText(editor.selection);
    }

    public getCursorPosition(
        editor: vscode.TextEditor
    ): vscode.Position {
        return editor.selection.active;
    }

    public onDidChangeActiveEditor(
        listener: (
            editor: vscode.TextEditor | undefined
        ) => void
    ): vscode.Disposable {
        return vscode.window.onDidChangeActiveTextEditor(
            listener
        );
    }

    public onDidChangeDocument(
        listener: (
            event: vscode.TextDocumentChangeEvent
        ) => void
    ): vscode.Disposable {
        return vscode.workspace.onDidChangeTextDocument(
            listener
        );
    }

    public onDidSaveDocument(
        listener: (
            document: vscode.TextDocument
        ) => void
    ): vscode.Disposable {
        return vscode.workspace.onDidSaveTextDocument(
            listener
        );
    }

    public onDidCloseDocument(
        listener: (
            document: vscode.TextDocument
        ) => void
    ): vscode.Disposable {
        return vscode.workspace.onDidCloseTextDocument(
            listener
        );
    }
}
