// Run from frontend after npm run compile with node --test scripts/live-analysis.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setTimeout: wait } = require('node:timers/promises');
const { buildSync } = require('esbuild');

function load(file, vscode) {
    const bundle = buildSync({
        entryPoints: [file], bundle: true, platform: 'node', write: false,
        external: ['vscode', 'web-tree-sitter']
    });
    const module = { exports: {} };
    const run = new Function('module', 'require', bundle.outputFiles[0].text);
    run(module, id => id === 'vscode' ? vscode : require(id));
    return module.exports;
}

test('live analysis follows the edited C document even with a webview active', async t => {
    const vscode = {
        Disposable: class { constructor(dispose) { this.dispose = dispose; } },
        commands: { registerCommand() {} },
        workspace: {
            getConfiguration: () => ({ get: (key, fallback) => key === 'debounceDelay' ? 5 : fallback }),
            onDidChangeConfiguration() {}
        }
    };
    const { CParser } = load('src/analysis/CParser.ts', vscode);
    const { ExtensionController } = load('src/application/ExtensionController.ts', vscode);
    const parser = new CParser(process.cwd() + '/dist/wasm');
    await parser.initialize();
    t.after(() => parser.dispose());
    let change, latest, resolveSlow;
    const requests = [];
    const api = {
        async predictComplexity(features) {
            requests.push(features);
            const score = requests.length;
            if (score === 4) {
                await new Promise(resolve => { resolveSlow = resolve; });
            }
            return { score, active_model: 'test', mock: true };
        }
    };
    const adapter = {
        getActiveDocument: () => undefined,
        isCDocument: doc => doc.languageId === 'c',
        getSourceCode: doc => doc.source,
        onDidChangeActiveEditor() {}, onDidCloseDocument() {},
        onDidChangeDocument(fn) { change = fn; }
    };
    const controller = new ExtensionController(api, {}, parser,
        { info() {}, warning() {}, error: assert.fail }, adapter,
        { updateResults(result) { latest = structuredClone(result); } });
    const subscriptions = [];
    controller.registerCommands({ subscriptions });
    t.after(() => subscriptions.forEach(item => item?.dispose()));
    const document = { languageId: 'c', version: 0, uri: 'file:///demo.c' };
    function edit(value) {
        document.version++;
        document.source = 'int f(){return ' + value + ';}\nint g(){return 0;}';
        change({ document, contentChanges: [{}] });
    }
    edit(1);
    edit(2);
    await wait(30);
    assert.equal(requests.length, 2);
    edit(3);
    await wait(30);
    assert.equal(requests.length, 3);
    assert.deepEqual(requests[0], requests[2]);
    assert.equal(latest.functions[1].complexityScore, 2);
    edit(4);
    await wait(30);
    assert.equal(latest.functions[0].pending, true);
    edit(5);
    await wait(30);
    resolveSlow();
    await wait(10);
    assert.equal(latest.documentVersion, 5);
    assert.equal(latest.functions[0].complexityScore, 5);
    assert.equal(requests.length, 5);
});

test('refactor handles repeated clicks, offline retry, stale files and discarded requests', async t => {
    let action, panel, resolveRequest;
    let calls = 0, edits = 0;
    const vscode = {
        ViewColumn: { Active: 1 },
        Range: class {},
        WorkspaceEdit: class { replace() {} },
        workspace: { async applyEdit() { edits++; await wait(5); return true; } },
        window: {
            showTextDocument() {},
            createWebviewPanel() {
                panel = {
                    reveal() {},
                    onDidDispose(fn) { this.dispose = fn; },
                    webview: {
                        onDidReceiveMessage(fn) {
                            action = fn;
                            return { dispose() {} };
                        }
                    }
                };
                return panel;
            }
        }
    };
    const { CParser } = load('src/analysis/CParser.ts', vscode);
    const { RefactorPanel } = load('src/presentation/RefactorPanel.ts', vscode);
    const parser = new CParser(process.cwd() + '/dist/wasm');
    await parser.initialize();
    t.after(() => parser.dispose());
    const document = { version: 1, positionAt: x => x, getText: () => 'int f(){return 1+1;}' };
    const response = { refactoredCode: 'int f(){return 2;}', model: 'test' };
    const view = new RefactorPanel({
        async refactor() {
            calls++;
            if (calls === 1) { throw new Error('offline'); }
            if (calls === 4) { return new Promise(resolve => { resolveRequest = resolve; }); }
            return response;
        }
    }, parser);
    const open = () => view.open(document, '0:f');
    open();
    open();
    await wait(0);
    assert.equal(calls, 1);
    assert.match(panel.webview.html, /id="retry"/);
    await Promise.all([action('retry'), action('retry')]);
    assert.equal(calls, 2);
    assert.match(panel.webview.html, /id="approve"/);
    document.version++;
    await action('approve');
    assert.equal(edits, 0);
    assert.doesNotMatch(panel.webview.html, /id="approve"/);
    open();
    await wait(0);
    await Promise.all([action('approve'), action('approve'), action('discard')]);
    assert.equal(edits, 1);
    open();
    await action('discard');
    resolveRequest(response);
    await wait(0);
    assert.doesNotMatch(panel.webview.html, /id="approve"/);
    assert.equal(edits, 1);
});

test('More allows both prototype options, cancellation and repeated clicks', async () => {
    const commands = new Map();
    const messages = [];
    const options = ['See Detailed Report', 'Give Feedback'];
    let selection, opens = 0;
    const vscode = {
        EventEmitter: class { fire() {} dispose() {} },
        Range: class {},
        CodeLens: class { constructor(range, command) { this.command = command; } },
        commands: { registerCommand(id, run) {
            commands.set(id, run);
            return { dispose: () => commands.delete(id) };
        } },
        window: {
            async showQuickPick(items) {
                opens++;
                assert.deepEqual(items, options);
                return selection;
            },
            showInformationMessage(message) { messages.push(message); }
        }
    };
    const { ComplexityCodeLensProvider } = load('src/presentation/ComplexityCodeLensProvider.js', vscode);
    const provider = new ComplexityCodeLensProvider({
        getConfiguration: () => ({ enabled: true, showCodeLens: true })
    });
    provider.updateResults({ documentUri: 'demo.c', documentVersion: 1, functions: [{ startLine: 0 }] });
    const lenses = provider.provideCodeLenses({ languageId: 'c', version: 1, uri: 'demo.c', lineCount: 1 }, {});
    const more = commands.get(lenses.find(l => l.command.title.startsWith('More')).command.command);
    await Promise.all([more(), more()]);
    assert.equal(opens, 1);
    assert.equal(messages.length, 0);
    for (selection of options) {
        await more();
        assert.ok(messages.at(-1).includes(selection));
    }
    assert.equal(messages.length, 2);
    provider.dispose();
    assert.equal(commands.size, 0);
});
