import { randomBytes } from 'node:crypto';
import { diffArrays } from 'diff';

function escapeHtml(value: string) {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function highlight(line: string) {
    const tokens = /(\/\/.*|\/\*.*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:if|else|return|switch|case|break|continue|for|while|do|default|goto|sizeof)\b|\b(?:int|char|float|double|void|long|short|unsigned|signed|const|static|struct|bool|size_t)\b|\b\d+\b|\b\w+(?=\s*\())/g;
    return line.split(tokens).map((part, index) => {
        const safe = escapeHtml(part);
        if (!(index % 2)) {
            return safe;
        }
        const color = part.startsWith('/') ? '#89a879' : /^["']/.test(part) ? '#efac88'
            : /^\d/.test(part) ? '#b5cea8' : /^(int|char|float|double|void|long|short|unsigned|signed|const|static|struct|bool|size_t)$/.test(part)
                ? '#76c4fa' : '#e3a6ef';
        return '<span style="color:' + color + '">' + safe + '</span>';
    }).join('');
}

export function comparisonHtml(name: string, source: string, proposal: string, status: string, retry: boolean) {
    const nonce = randomBytes(18).toString('hex');
    const original = source.replace(/\r\n/g, '\n');
    const changed = !!proposal && original !== proposal;
    const left = original.split('\n');
    const right = proposal ? proposal.split('\n') : [];
    const parts = proposal && diffArrays(left, right, { maxEditLength: 1500 });
    let rows = '';
    let i = 0, j = 0;
    function cell(line: string | undefined, number: number, mark: string) {
        if (line === undefined) {
            return '<div class="blank"></div>';
        }
        return '<div class="' + (mark ? 'change' : '') + '"><b>' + number + ' ' + mark +
            '</b><code>' + highlight(line) + '</code></div>';
    }
    function block(a: string[], b: string[], modified: boolean) {
        for (let k = 0; k < Math.max(a.length, b.length); k++) {
            rows += cell(a[k], k < a.length ? ++i : i, modified ? '−' : '') +
                cell(b[k], k < b.length ? ++j : j, modified ? '+' : '');
        }
    }
    if (parts) {
        for (let n = 0; n < parts.length; n++) {
            const part = parts[n];
            if (part.removed) {
                block(part.value, parts[n + 1]?.added ? parts[++n].value : [], true);
            } else {
                block(part.added ? [] : part.value, part.value, !!part.added);
            }
        }
    } else {
        block(left, right, changed);
    }
    return `<!doctype html><html lang="en"><head>
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}'">
    <style>
    *{box-sizing:border-box}
    body{margin:0;padding:0;background:#15171b;color:#e4e7ed;font:13px var(--vscode-font-family,sans-serif)}
    header,footer,section{display:flex;align-items:center;gap:10px}
    header{padding:14px 18px;flex-wrap:wrap;background:#1d2026;border-bottom:1px solid #353941}
    strong{font:600 15px var(--vscode-editor-font-family,monospace);overflow-wrap:anywhere;margin-right:auto}
    small{color:#a6afbf;letter-spacing:1.4px;font-weight:bold}
    button{font:inherit;font-weight:600;border:0;border-radius:5px;padding:7px 16px;cursor:pointer;background:#7adca0;color:#102718}
    #discard{background:#54262e;color:#ffb6bc;border:1px solid #97414a}
    button:disabled{opacity:.55;cursor:wait}button:hover{filter:brightness(1.18)}button:focus-visible{outline:2px solid white;outline-offset:2px}
    main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));font:var(--vscode-editor-font-size,13px)/1.65 var(--vscode-editor-font-family,monospace)}
    section{position:sticky;top:0;background:#22252c;padding:11px 16px;font:600 13px var(--vscode-font-family,sans-serif);z-index:1}
    section:first-child{color:#ffa5aa}section:nth-child(2){color:#93e4ac}
    main>:nth-child(even){border-left:1px solid #393e47}
    main div{display:flex;min-height:1.65em;padding-right:8px}
    b{flex:none;width:6ch;text-align:right;margin-right:1ch;color:#929aa7;user-select:none;white-space:pre;font-weight:400}
    code{white-space:pre-wrap;overflow-wrap:anywhere;tab-size:4;font:inherit;color:inherit}
    .change{background:#482329}.change:nth-child(even){background:#173b2a}
    .change b{color:#ff9da5}.change:nth-child(even) b{color:#93e4ac}
    .blank{background:#1c1e23}
    footer{padding:10px 18px;color:#c2cad6;background:#191c22}
    </style></head><body>
    <header><small>3C-PRO / REFACTOR</small><strong>${escapeHtml(name)}()</strong>
    ${changed ? '<button id="approve">✓ Approve</button>' : retry ? '<button id="retry">Retry</button>' : ''}
    <button id="discard">✕ Discard</button></header>
    <footer role="status">${escapeHtml(status)}${changed ? ' · Review changes before applying' : ''}</footer>
    <main><section>− Original</section><section>+ Refactored</section>${rows}</main>
    <script nonce="${nonce}">
    const api = acquireVsCodeApi();
    document.querySelectorAll('button').forEach(button => button.onclick = () => {
        document.querySelectorAll('button').forEach(item => item.disabled = true);
        api.postMessage(button.id);
    });
    </script></body></html>`;
}
