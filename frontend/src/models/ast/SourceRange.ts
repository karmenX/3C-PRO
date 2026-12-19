import type { SourcePosition } from './SourcePosition';

export interface SourceRange {
    readonly start: SourcePosition;
    readonly end: SourcePosition;
}