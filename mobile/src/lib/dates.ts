// dates.ts
// Small helpers for dates. Deadlines are saved as text like 2026-12-25.

// turns "2026-12-25" into a Date object
export function fromDateText(dateText: string): Date {
  // split the text into the year, month and day numbers
  const parts = dateText.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  // JavaScript counts months from 0, so I take 1 off the month
  return new Date(year, month - 1, day);
}

// turns a Date object into "2026-12-25"
export function toDateText(date: Date): string {
  const year = date.getFullYear();

  // padStart adds a 0 in front, so 5 becomes "05"
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return year + "-" + month + "-" + day;
}

// turns "2026-12-25" into "Fri, Dec 25" for the task list
export function formatDueDate(dateText: string): string {
  return fromDateText(dateText).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// turns "2026-12-25" into "Fri, Dec 25, 2026" for the form
export function formatFullDate(dateText: string): string {
  return fromDateText(dateText).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
