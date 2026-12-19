
const esbuild = require('esbuild');
const fs = require('node:fs/promises');
const path = require('node:path');

const production = process.argv.includes('--production');
const watch = process.argv.includes('--watch');

/**
 * Copies the required WASM assets into the build output.
 *
 * @type {import('esbuild').Plugin}
 */
const wasmAssetsPlugin = {
    name: 'wasm-assets',

    setup(build) {
        build.onEnd(async (result) => {
            if (result.errors.length > 0) {
                return;
            }

            const wasmDirectory = path.join(
                __dirname,
                'dist',
                'wasm'
            );

            await fs.mkdir(wasmDirectory, {
                recursive: true
            });

            const assets = [
                {
                    source: path.join(
                        __dirname,
                        'node_modules',
                        'web-tree-sitter',
                        'web-tree-sitter.wasm'
                    ),
                    destination: path.join(
                        wasmDirectory,
                        'web-tree-sitter.wasm'
                    )
                },
                {
                    source: path.join(
                        __dirname,
                        'node_modules',
                        'tree-sitter-c',
                        'tree-sitter-c.wasm'
                    ),
                    destination: path.join(
                        wasmDirectory,
                        'tree-sitter-c.wasm'
                    )
                }
            ];

            await Promise.all(
                assets.map(({ source, destination }) =>
                    fs.copyFile(source, destination)
                )
            );

            console.log('[wasm] Runtime and C grammar copied.');
        });
    }
};

/**
 * @type {import('esbuild').Plugin}
 */
const esbuildProblemMatcherPlugin = {
    name: 'esbuild-problem-matcher',

    setup(build) {
        build.onStart(() => {
            console.log('[watch] build started');
        });

        build.onEnd((result) => {
            result.errors.forEach(({ text, location }) => {
                console.error(`✘ [ERROR] ${text}`);

                if (location) {
                    console.error(
                        `    ${location.file}:${location.line}:${location.column}:`
                    );
                }
            });

            console.log('[watch] build finished');
        });
    }
};

async function main() {
    const ctx = await esbuild.context({
        entryPoints: [
            'src/extension.ts'
        ],
        bundle: true,
        format: 'cjs',
        minify: production,
        sourcemap: !production,
        sourcesContent: false,
        platform: 'node',
        outfile: 'dist/extension.js',
        external: ['vscode'],
        logLevel: 'silent',
        plugins: [
            wasmAssetsPlugin,
            esbuildProblemMatcherPlugin
        ],
    });

    if (watch) {
        await ctx.watch();
    } else {
        try {
            await ctx.rebuild();
        } finally {
            await ctx.dispose();
        }
    }
}

main().catch(error => {
    console.error(error);
    process.exit(1);
});
