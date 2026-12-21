
import type { ComplexityLevel } from './ComplexityLevel';

export interface FunctionAnalysisResult {

    readonly functionId: string;

    readonly functionName: string;

    readonly startLine: number;

    readonly endLine: number;

    readonly complexityScore: number;

    readonly complexityLevel?: ComplexityLevel;

    readonly model?: string;

    // Output text returned by the ML VM, e.g. "MOCK ML: PREDICTION: 7, FUNC NO: 12".
    readonly message?: string;

    // True when the ML VM could not be reached for this function.
    readonly mock?: boolean;

    readonly pending?: boolean;

    readonly unavailable?: boolean;
}
