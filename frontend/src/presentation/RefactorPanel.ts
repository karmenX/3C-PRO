import * as vscode from 'vscode';
import type { ApiClient } from '../infrastructure/ApiClient';
import type { CParser } from '../analysis/CParser';
import { comparisonHtml } from './comparisonHtml';

export class RefactorPanel implements vscode.Disposable {
    private readonly panels = new Map<vscode.TextDocument, { panel: vscode.WebviewPanel; id: string; version: number }>();

    constructor(private api: ApiClient, private parser: CParser) {}

    dispose() {
        for (const { panel } of this.panels.values()) {
            panel.dispose();
        }
    }

    open(document: vscode.TextDocument, id: string) {
        if (document.isClosed) {
            return;
        }
        const previous = this.panels.get(document);
        if (previous?.id === id && previous.version === document.version) {
            previous.panel.reveal();
            return;
        }
        const fn = this.parser.findFunctions(document.getText())
            .find(item => item.startLine + ':' + item.functionName === id);
        if (!fn) {
            return;
        }
        const version = document.version;
        const range = new vscode.Range(document.positionAt(fn.startOffset),
            document.positionAt(fn.startOffset + fn.code.length));
        const current = () => !document.isClosed && version === document.version &&
            document.getText(range) === fn.code;
        if (!current()) {
            void vscode.window.showWarningMessage('Run analysis again before refactoring.');
            return;
        }

        previous?.panel.dispose();
        const panel = vscode.window.createWebviewPanel('threecpro.refactor',
            'Refactor · ' + fn.functionName, vscode.ViewColumn.Active,
            { enableScripts: true, localResourceRoots: [] });
        this.panels.set(document, { panel, id, version });
        const active = () => this.panels.get(document)?.panel === panel;
        let applying = false;
        let canRetry = false;
        let proposal = '';
        let busy = false;
        const render = (status: string, retry = false) => {
            if (active()) {
                canRetry = retry;
                panel.webview.html = comparisonHtml(fn.functionName, fn.code, proposal, status, retry);
            }
        };
        const stale = () => {
            proposal = '';
            render('Source changed or closed. Run Refactor again.');
        };
        const load = async () => {
            if (!current()) {
                return stale();
            }
            busy = true;
            render('Generating suggestion…');
            try {
                const response = await this.api.refactor(fn.code);
                if (!active()) {
                    return;
                }
                if (!current()) {
                    return stale();
                }
                const code = response.refactoredCode.replace(/\r\n/g, '\n');
                const [candidate] = this.parser.findFunctions(code);
                if (!candidate || candidate.functionName !== fn.functionName || candidate.code !== code) {
                    return render('Expected one valid C function with the same name.', true);
                }
                proposal = code;
                render(code === fn.code.replace(/\r\n/g, '\n') ? 'No changes suggested' : response.model);
            } catch (error) {
                render('Refactor failed. Check the backend and Gemini configuration.', true);
            } finally {
                busy = false;
            }
        };

        const handleAction = async (action: unknown) => {
            if (!active() || applying) {
                return;
            }
            if (action === 'discard') {
                panel.dispose();
                return;
            }
            if (busy) {
                return;
            }
            if (action === 'retry' && canRetry) {
                return load();
            }
            if (action !== 'approve' || !proposal || proposal === fn.code.replace(/\r\n/g, '\n')) {
                return;
            }
            if (!current()) {
                return stale();
            }
            applying = true;
            try {
                const edit = new vscode.WorkspaceEdit();
                edit.replace(document.uri, range, proposal);
                if (!await vscode.workspace.applyEdit(edit)) {
                    throw new Error('Edit rejected');
                }
                if (active()) {
                    panel.dispose();
                    await vscode.window.showTextDocument(document);
                }
            } catch {
                render('Could not apply the edit. Check file permissions.');
            } finally {
                applying = false;
            }
        };
        const fail = () => {
            if (active()) {
                panel.dispose();
                void vscode.window.showWarningMessage('3C-PRO: Could not display the comparison. Try again.');
            }
        };
        const listener = panel.webview.onDidReceiveMessage(action => handleAction(action).catch(fail));
        panel.onDidDispose(() => {
            listener.dispose();
            if (active()) {
                this.panels.delete(document);
            }
        });
        void load().catch(fail);
    }
}
