import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(
  amount: number | null | undefined,
  currency: string = "RON"
): string {
  if (amount === null || amount === undefined || isNaN(amount)) return "0.00 " + currency;
  return (
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount) +
    " " +
    currency
  );
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "—";
  try {
    if (typeof dateString === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateString.trim())) {
      const [year, month, day] = dateString.trim().split("-");
      return `${day}.${month}.${year}`;
    }
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  } catch {
    return dateString;
  }
}

export function formatDisplayId(
  value: string | null | undefined,
  options?: {
    prefix?: string;
    head?: number;
    tail?: number;
    maxLength?: number;
  }
): string {
  if (!value) return "—";
  const raw = value.trim();
  if (!raw) return "—";

  const prefix = options?.prefix ?? "";
  const head = options?.head ?? 3;
  const tail = options?.tail ?? 4;
  const maxLength = options?.maxLength ?? 14;

  if (raw.length <= maxLength) {
    return prefix && !raw.startsWith(prefix) ? `${prefix}${raw}` : raw;
  }

  const formatted = `${raw.slice(0, head)}...${raw.slice(-tail)}`;
  return prefix && !formatted.startsWith(prefix) ? `${prefix}${formatted}` : formatted;
}

const LONG_ID_REGEX =
  /\b(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?:pi|ch|pm|cs|seti|re|po|in|evt)_[A-Za-z0-9]{12,})\b/gi;

export function formatTextWithShortIds(text: string | null | undefined): string {
  if (!text) return "—";
  return text.replace(LONG_ID_REGEX, (token) => formatDisplayId(token));
}
