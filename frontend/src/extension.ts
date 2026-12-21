
import * as vscode from 'vscode';
import { RefactorPanel } from './presentation/RefactorPanel';

import { ExtensionController } from './application/ExtensionController';
import { ApiClient } from './infrastructure/ApiClient';
import { NotificationManager } from './presentation/NotificationManager';
import { ExtensionLogger } from './infrastructure/ExtensionLogger';
import { CParser } from './analysis/CParser';
import { ConfigurationManager } from './infrastructure/ConfigurationManager';
import { EditorAdapter } from './infrastructure/EditorAdapter';
import { StatusBarManager } from './presentation/StatusBarManager';
import { AnalysisStatus } from './models/AnalysisStatus';
import { ComplexityCodeLensProvider } from './presentation/ComplexityCodeLensProvider';
import { DecorationManager } from './presentation/DecorationManager';

export function activate(
    context: vscode.ExtensionContext
): void {

    // Infrastructure
    const logger = new ExtensionLogger();

    const configurationManager = new ConfigurationManager();

    const apiClient = new ApiClient(configurationManager);

    const editorAdapter = new EditorAdapter();

    // Presentation
    const notificationManager = new NotificationManager();

    const statusBarManager = new StatusBarManager();

    const codeLensProvider =
        new ComplexityCodeLensProvider(
            configurationManager
        );

    const decorationManager =
        new DecorationManager(
            configurationManager
        );

    // Analysis
    const cParser = new CParser(
        context.asAbsolutePath('dist/wasm')
    );

    const refactorPanel = new RefactorPanel(apiClient, cParser);
    context.subscriptions.push(refactorPanel);
    codeLensProvider.onRefactor = (document, id) => refactorPanel.open(document, id);

    // Application
    const extensionController = new ExtensionController(
        apiClient,
        notificationManager,
        cParser,
        logger,
        editorAdapter,
        codeLensProvider
    );

    // CodeLens registration
    const codeLensRegistration =
        vscode.languages.registerCodeLensProvider(
            { language: 'c' },
            codeLensProvider
        );

    // Status bar synchronization
    const refreshStatusBar = (): void => {

        const document =
            editorAdapter.getActiveDocument();

        const configuration =
            configurationManager.getConfiguration(
                document?.uri
            );

        statusBarManager.setVisible(
            configuration.showStatusBar
        );

        if (!configuration.enabled) {

            statusBarManager.setStatus(
                AnalysisStatus.Disabled
            );

            return;
        }

        if (
            !document ||
            !editorAdapter.isCDocument(document)
        ) {

            statusBarManager.setStatus(
                AnalysisStatus.NoCFile
            );

            return;
        }

        statusBarManager.setStatus(
            AnalysisStatus.Ready
        );
    };

    // Configuration change listener
    const configurationListener =
        configurationManager.onDidChangeConfiguration(() => {

            logger.info(
                'Extension configuration changed.'
            );

            refreshStatusBar();

            codeLensProvider.refresh();

            decorationManager.refresh();
        });

    // Active editor change listener
    const activeEditorListener =
        editorAdapter.onDidChangeActiveEditor(() => {

            refreshStatusBar();
        });

    // Visible editors change listener
    const visibleEditorsListener =
        vscode.window.onDidChangeVisibleTextEditors(() => {

            decorationManager.refresh();
        });

    // Document change listener
    const documentChangeListener =
        editorAdapter.onDidChangeDocument(event => {

            if (event.contentChanges.length > 0) {

                codeLensProvider.clearResults(
                    event.document.uri
                );

                decorationManager.clearResults(
                    event.document.uri
                );
            }
        });

    // Document close listener
    const documentCloseListener =
        editorAdapter.onDidCloseDocument(document => {

            codeLensProvider.clearResults(
                document.uri
            );

            decorationManager.clearResults(
                document.uri
            );
        });

    // Resource lifecycle management
    context.subscriptions.push(
        logger,
        cParser,
        statusBarManager,
        codeLensRegistration,
        codeLensProvider,
        decorationManager,
        configurationListener,
        activeEditorListener,
        visibleEditorsListener,
        documentChangeListener,
        documentCloseListener
    );

    // Command registration
    extensionController.registerCommands(context);

    // Initial UI state
    refreshStatusBar();

    decorationManager.refresh();

    logger.info('Extension activated.');
}

export function deactivate(): void {
    console.log('[3C-PRO] Extension deactivated.');
}
