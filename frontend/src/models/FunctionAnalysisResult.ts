
import type { ComplexityLevel } from './ComplexityLevel';

export interface FunctionAnalysisResult {

    readonly functionId: string;

    readonly functionName: string;

    readonly startLine: number;

    readonly endLine: number;

    readonly complexityScore: number;

    readonly complexityLevel?: ComplexityLevel;
}
