import type { Node } from 'web-tree-sitter';

// JSON keys match CodeFeaturesDto and SRS Figure 10.
export interface CodeFeatures {
    LOC: number;
    nesting_level: number;
    if: number;
    else: number;
    for: number;
    while: number;
    switch: number;
    and_or: number;
    ternary: number;
    break: number;
    pointer: number;
    recursive: 0 | 1;
    no_of_parameters: number;
}

export class FeatureExtractor {
    // Consume the live syntax node before CParser releases its tree.
    public extract(fn: Node): CodeFeatures {
        if (fn.type !== 'function_definition' || fn.hasError) {
            throw new Error('Expected a complete C function definition.');
        }

        // The parameter list closest to the name belongs to the function,
        // even when the return type is itself a function pointer.
        let name = fn.childForFieldName('declarator');
        let parameters: Node | null = null;
        while (name && name.type !== 'identifier') {
            if (name.type === 'function_declarator') {
                parameters = name.childForFieldName('parameters');
            }
            name = name.childForFieldName('declarator')
                ?? (name.type === 'parenthesized_declarator' ? name.firstNamedChild : null);
        }
        if (!name || !parameters) {
            throw new Error('Cannot identify C function signature.');
        }
        const functionName = name.text;
        const args = parameters.namedChildren.filter(child =>
            child.type === 'parameter_declaration' || child.type === 'identifier'
        );
        const voidOnly = args.length === 1 &&
            args[0].childForFieldName('type')?.text === 'void' &&
            !args[0].childForFieldName('declarator');

        const result: CodeFeatures = {
            LOC: fn.endPosition.row - fn.startPosition.row + 1,
            nesting_level: 0, if: 0, else: 0, for: 0, while: 0, switch: 0,
            and_or: 0, ternary: 0, break: 0, pointer: 0, recursive: 0,
            no_of_parameters: voidOnly ? 0 : args.length
        };

        const visit = (node: Node, depth: number): void => {
            switch (node.type) {
                case 'if_statement':
                    result.if++;
                    depth++;
                    break;
                case 'else_clause':
                    result.else++;
                    break;
                case 'for_statement':
                    result.for++;
                    depth++;
                    break;
                case 'while_statement':
                case 'do_statement':
                    result.while++;
                    depth++;
                    break;
                case 'switch_statement':
                    result.switch++;
                    depth++;
                    break;
                case 'break_statement':
                    result.break++;
                    break;
                case 'conditional_expression':
                    result.ternary++;
                    break;
                case 'binary_expression': {
                    const op = node.childForFieldName('operator')?.text;
                    if (op === '&&' || op === '||') {
                        result.and_or++;
                    }
                    break;
                }
                case 'pointer_declarator':
                case 'abstract_pointer_declarator':
                    result.pointer++;
                    break;
                case 'call_expression':
                    if (node.childForFieldName('function')?.text === functionName) {
                        result.recursive = 1;
                    }
                    break;
            }
            result.nesting_level = Math.max(result.nesting_level, depth);
            for (const child of node.namedChildren) {
                // An else-if continues the chain at the same control depth.
                const chained = node.type === 'else_clause' && child.type === 'if_statement';
                visit(child, chained ? depth - 1 : depth);
            }
        };
        visit(fn, 0);
        return result;
    }
}
