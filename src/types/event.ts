export type EventStatus = "Draft" | "Open" | "SoldOut" | "Cancelled" | "Completed";

export type Event = {
    id: number;
    startsAt: string;
    title: string;
    capacity: number;
    status: EventStatus;
    registeredCount: number;
};
export type DbEventRow = Omit<Event, "startsAt"> & {
    startsAt: Date;
};
export type DeleteEventResult = "deleted" | "not-found" | "has-registrations";
export type EventUpdate = Partial<Omit<Event, "id" | "registeredCount">>;
export type CreateEventInput = Omit<Event, "id" | "registeredCount">;

export type DbCreatedEventRow = Pick<
    Event,
    "id" | "title" | "capacity" | "status"
> & {
    startsAt: Date;
};