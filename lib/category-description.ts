import { categoryLabel } from "./category-label";

const descriptions: Record<string, string> = {
  edtech: "Learning software and apps, including digital learning platforms and educational technology.",
  "education & training": "Classes, coaching, tutoring and vocational training services.",
  healthtech: "Technology for healthcare, including digital health tools, clinical software and medical devices.",
  "healthcare & wellness": "Healthcare and wellness services, including clinics, care delivery, fitness and wellbeing programmes.",
};

export function categoryDescription(name: string, fallback?: string | null) {
  return descriptions[categoryLabel(name).toLowerCase()] ?? fallback ?? "";
}
