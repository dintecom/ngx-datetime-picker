/** The base with the overrides over it: an override that is undefined does not replace the value of the base */
export function withDefined<T extends object>(base: T, overrides?: Partial<T>): T {
    const result = { ...base };
    for (const key of Object.keys(overrides ?? {}) as (keyof T)[]) {
        const value = overrides?.[key];
        if (value !== undefined) {
            result[key] = value;
        }
    }
    return result;
}
