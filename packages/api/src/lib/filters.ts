export const groupFilters = ["core", "family", "friends"] as const;

export type GroupFilter = (typeof groupFilters)[number];
