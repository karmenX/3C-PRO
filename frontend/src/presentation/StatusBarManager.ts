
import * as vscode from 'vscode';

import { AnalysisStatus } from '../models/AnalysisStatus';

export class StatusBarManager implements vscode.Disposable {

    private readonly statusBarItem: vscode.StatusBarItem;

    private currentStatus: AnalysisStatus =
        AnalysisStatus.Ready;

    constructor() {
        this.statusBarItem =
            vscode.window.createStatusBarItem(
                vscode.StatusBarAlignment.Right,
                100
            );

        this.statusBarItem.name = '3C-PRO';

        this.setStatus(AnalysisStatus.Ready);
    }

    public setStatus(
        status: AnalysisStatus,
        detail?: string
    ): void {

        this.currentStatus = status;

        this.statusBarItem.backgroundColor = undefined;

        switch (status) {

            case AnalysisStatus.Ready:
                this.statusBarItem.text =
                    '$(check) 3C-PRO: Ready';

                this.statusBarItem.tooltip =
                    detail ?? '3C-PRO is ready for analysis.';
                break;

            case AnalysisStatus.Analyzing:
                this.statusBarItem.text =
                    '$(sync~spin) 3C-PRO: Analyzing...';

                this.statusBarItem.tooltip =
                    detail ?? 'Analyzing C source code.';
                break;

            case AnalysisStatus.Completed:
                this.statusBarItem.text =
                    '$(check-all) 3C-PRO: Analysis Complete';

                this.statusBarItem.tooltip =
                    detail ?? 'Analysis completed successfully.';
                break;

            case AnalysisStatus.Error:
                this.statusBarItem.text =
                    '$(warning) 3C-PRO: Error';

                this.statusBarItem.tooltip =
                    detail ?? 'An analysis error occurred.';

                this.statusBarItem.backgroundColor =
                    new vscode.ThemeColor(
                        'statusBarItem.errorBackground'
                    );
                break;

            case AnalysisStatus.Disabled:
                this.statusBarItem.text =
                    '$(debug-pause) 3C-PRO: Disabled';

                this.statusBarItem.tooltip =
                    detail ?? '3C-PRO analysis is disabled.';
                break;

            case AnalysisStatus.NoCFile:
                this.statusBarItem.text =
                    '$(info) 3C-PRO: No C File';

                this.statusBarItem.tooltip =
                    detail ?? 'Open a C file to start analysis.';
                break;
        }
    }

    public getStatus(): AnalysisStatus {
        return this.currentStatus;
    }

    public setVisible(visible: boolean): void {
        if (visible) {
            this.statusBarItem.show();
        } else {
            this.statusBarItem.hide();
        }
    }

    public dispose(): void {
        this.statusBarItem.dispose();
    }
}
