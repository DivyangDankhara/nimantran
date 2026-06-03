import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Compose class names: clsx + tailwind-merge. The single class-merge helper (docs/engineering/03). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
