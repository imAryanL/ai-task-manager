// types.ts
// The shape of a task, the same as one row in the tasks table in Supabase.
// Other files import this so they all agree on what a task looks like.

export type Task = {
  id: string;
  title: string;
  description: string;
  status: "todo" | "done";
  priority: "low" | "medium" | "high";
  // a date written like 2026-12-25, or null when there is no deadline
  deadline: string | null;
  created_at: string;
};

// a task that the AI found, shown on the review screen before it is saved
// it has no id yet because it is not in the database, key only tells the cards apart
export type ReviewTask = {
  key: string;
  title: string;
  description: string;
  priority: string;
  deadline: string | null;
};
