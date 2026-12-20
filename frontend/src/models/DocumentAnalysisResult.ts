
import type {
    FunctionAnalysisResult
} from './FunctionAnalysisResult';

export interface DocumentAnalysisResult {

    readonly documentUri: string;

    readonly documentVersion: number;

    readonly functions: readonly FunctionAnalysisResult[];
}
