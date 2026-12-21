import {
  Apple,
  Backpack,
  Bath,
  FileText,
  HeartPulse,
  type LucideIcon,
  Route,
  Shirt,
  Smartphone,
  SprayCan,
  ToyBrick,
} from "lucide-react";
import type { TripSection } from "../types/sections.ts";

/**
 * Іконки розділів «Валізи» — на нижній панелі й у рядках «В дорогу» (TRIP-04). Розділи з
 * позиціями — ті самі іконки, що в «Запасах» і «Речах» (перевіряє `appModules.test.ts`, ADR-037);
 * «В дорогу» — свій.
 */
export const TRIP_SECTION_ICONS: Record<TripSection, LucideIcon> = {
  road: Route,
  clothes: Shirt,
  hygiene: Bath,
  pharmacy: HeartPulse,
  electronics: Smartphone,
  documents: FileText,
  toys: ToyBrick,
  otherBelongings: Backpack,
  chemicals: SprayCan,
  groceries: Apple,
};
