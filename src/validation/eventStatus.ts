import type { EventStatus } from "../types/event.js";

export const VALID_STATUSES: readonly EventStatus[] = [
    "Draft", "Open", "SoldOut", "Cancelled", "Completed",
];

export function isEventStatus(value: unknown): value is EventStatus {
    return typeof value === "string" && VALID_STATUSES.some((status) => status === value);
}
