// validate-tasks.ts (step 4b)
// Checks the tasks that Claude sends back, before they go to the app.
// isRealDate checks a date, cleanTasks cleans the whole list.

// the shape of one cleaned task (deadline is text, or null when there is none)
type CleanTask = {
  title: string;
  description: string;
  priority: string;
  deadline: string | null;
};

// returns true if the text is a real date written like 2026-12-25
export function isRealDate(dateText: string): boolean {
  // the text must look like 4 digits, a dash, 2 digits, a dash, 2 digits
  const looksRight = /^\d{4}-\d{2}-\d{2}$/.test(dateText);
  if (!looksRight) {
    return false;
  }

  // split "2026-12-25" into the year, month and day numbers
  const parts = dateText.split("-");
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  // build the date, JavaScript counts months from 0, so I take 1 off the month
  const date = new Date(year, month - 1, day);

  // a fake date like 2026-02-30 turns into March 2, so it will not match
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return false;
  }

  return true;
}

// the only priorities that are allowed
const ALLOWED_PRIORITIES = ["low", "medium", "high"];

// cleans the list of tasks from Claude
// unusable tasks are dropped, small problems are fixed
export function cleanTasks(tasks: unknown) {
  const cleanList: CleanTask[] = [];

  // if it is not a list at all, there is nothing to clean
  if (!Array.isArray(tasks)) {
    return cleanList;
  }

  // go through the tasks one by one
  for (const task of tasks) {
    // the title must be text, otherwise I skip this task (continue = go to the next one)
    if (!task || typeof task.title !== "string") {
      continue;
    }

    // remove extra spaces, and skip the task if nothing is left
    const title = task.title.trim();
    if (title === "") {
      continue;
    }

    // the description must be text, otherwise it becomes empty
    let description = "";
    if (typeof task.description === "string") {
      description = task.description.trim();
    }

    // the priority must be one of the three words, otherwise it becomes medium
    let priority = "medium";
    if (ALLOWED_PRIORITIES.includes(task.priority)) {
      priority = task.priority;
    }

    // the deadline must be a real date, otherwise it becomes null
    let deadline: string | null = null;
    if (typeof task.deadline === "string" && isRealDate(task.deadline)) {
      deadline = task.deadline;
    }

    // keep the cleaned task
    cleanList.push({
      title: title,
      description: description,
      priority: priority,
      deadline: deadline,
    });
  }

  return cleanList;
}
