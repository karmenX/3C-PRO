
import * as vscode from 'vscode';
import type { ExtensionConfiguration } from '../models/ExtensionConfiguration';

export class ConfigurationManager {

    private static readonly SECTION = '3c-pro';

    public getConfiguration(
        resource?: vscode.Uri
    ): ExtensionConfiguration {

        const config = vscode.workspace.getConfiguration(
            ConfigurationManager.SECTION,
            resource
        );

        return {
            backendUrl: config.get<string>(
                'backendUrl', 'http://localhost:8080'
            ),
            requestTimeout: config.get<number>(
                'requestTimeout', 5000
            ),
            enabled: config.get<boolean>(
                'enabled', true
            ),
            autoAnalysis: config.get<boolean>(
                'autoAnalysis', true
            ),
            debounceDelay: config.get<number>(
                'debounceDelay', 1000
            ),
            showCodeLens: config.get<boolean>(
                'showCodeLens', true
            ),
            showDecorations: config.get<boolean>(
                'showDecorations', true
            ),
            showStatusBar: config.get<boolean>(
                'showStatusBar', true
            )
        };
    }

    public onDidChangeConfiguration(
        listener: () => void
    ): vscode.Disposable {

        return vscode.workspace.onDidChangeConfiguration(
            event => {
                if (
                    event.affectsConfiguration(
                        ConfigurationManager.SECTION
                    )
                ) {
                    listener();
                }
            }
        );
    }
}
