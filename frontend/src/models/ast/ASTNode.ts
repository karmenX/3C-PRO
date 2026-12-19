import type { SourceRange } from './SourceRange';

export interface ASTNode {
    readonly kind: string;
    readonly range: SourceRange;
}