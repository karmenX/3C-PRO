
export interface ExtensionConfiguration {
    readonly backendUrl: string;
    readonly requestTimeout: number;
    readonly enabled: boolean;
    readonly autoAnalysis: boolean;
    readonly debounceDelay: number;
    readonly showCodeLens: boolean;
    readonly showDecorations: boolean;
    readonly showStatusBar: boolean;
}
