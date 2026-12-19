
const path = require('node:path');
const TreeSitter = require('web-tree-sitter');

async function main() {
    let parser;
    let tree;

    try {
        // 1. Initialize the WASM runtime
        await TreeSitter.Parser.init();

        console.log('[OK] Tree-sitter runtime initialized.');

        // 2. Resolve the C grammar path
        const grammarPath = path.resolve(
            __dirname,
            '../node_modules/tree-sitter-c/tree-sitter-c.wasm'
        );

        // 3. Load the C grammar
        const language = await TreeSitter.Language.load(
            grammarPath
        );

        console.log('[OK] C grammar loaded.');

        // 4. Verify ABI compatibility
        const grammarAbi = language.abiVersion;
        const minAbi = TreeSitter.MIN_COMPATIBLE_VERSION;
        const maxAbi = TreeSitter.LANGUAGE_VERSION;

        console.log('\n--- ABI Compatibility ---');
        console.log('Grammar ABI:', grammarAbi);
        console.log('Minimum supported ABI:', minAbi);
        console.log('Maximum supported ABI:', maxAbi);

        if (grammarAbi < minAbi || grammarAbi > maxAbi) {
            throw new Error('Incompatible grammar ABI.');
        }

        console.log('[OK] ABI versions are compatible.');

        // 5. Create and configure the parser
        parser = new TreeSitter.Parser();
        parser.setLanguage(language);

        // 6. Define sample C source code
        const sourceCode = `
int sum(int a, int b) {
    return a + b;
}
`;

        // 7. Parse the source code
        tree = parser.parse(sourceCode);

        if (!tree) {
            throw new Error('Parsing returned no syntax tree.');
        }

        // 8. Inspect the generated syntax tree
        console.log('\n--- Source Code ---');
        console.log(sourceCode);

        console.log('\n--- Syntax Tree ---');
        console.log(tree.rootNode.toString());

        console.log('\n--- Root Node ---');
        console.log('Type:', tree.rootNode.type);
        console.log('Has errors:', tree.rootNode.hasError);
        console.log(
            'Named child count:',
            tree.rootNode.namedChildCount
        );

        if (tree.rootNode.hasError) {
            throw new Error('Unexpected syntax errors.');
        }

        console.log('\n[OK] C parsing completed successfully.');

    } finally {
        // 9. Release WASM resources
        tree?.delete();
        parser?.delete();
    }
}

main().catch((error) => {
    console.error('[ERROR]', error);
    process.exitCode = 1;
});
