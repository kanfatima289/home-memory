export const SERVICE_CATEGORIES = [
  "AC servicing",
  "Cleaning",
  "Plumbing",
  "Electrical",
  "Appliance repair",
  "Painting",
  "Pest control",
  "Salon at home",
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export function isServiceCategory(value: string): value is ServiceCategory {
  return (SERVICE_CATEGORIES as readonly string[]).includes(value);
}
