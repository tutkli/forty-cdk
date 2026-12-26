export declare function rootSingletonClasses(source: string, fileName?: string): string[];

export declare function rawRootInjectableCount(source: string): number;

export declare function tokenDefinitions(bundle: string): string[];

export declare function rawTokenCount(bundle: string): number;

export declare const PARALLEL_TOKENS: Readonly<Record<string, readonly string[]>>;

export declare function isParallelToken(name: string, files: Iterable<string>): boolean;
