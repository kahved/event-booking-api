function parsePositiveId(value: unknown): number | null {
    const num =
        typeof value === "string" && value.trim() !== "" 
        ? Number(value) 
        : value;

    if (typeof num === "number" && Number.isInteger(num) && num > 0) {
        return num;
    }
    return null;
}
