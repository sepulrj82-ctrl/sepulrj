export interface TrackerStep {
  key: string;
  label: string;
  dateTime?: string | null; // null/undefined -> N/A
  status: "done" | "current" | "pending";
}
