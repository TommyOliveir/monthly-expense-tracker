export const maintenanceKeys = {
  all: ["maintenance"] as const,
  requests: () => [...maintenanceKeys.all, "requests"] as const,
  people: () => [...maintenanceKeys.all, "people"] as const,
};
