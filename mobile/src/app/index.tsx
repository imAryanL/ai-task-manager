// index.tsx
// The task list screen, the first screen after signing in.
// It loads the user's tasks from Supabase and shows them in two groups: To do and Done.
// From here the user can add a task, extract tasks from text, open a task to edit it,
// tick a task as done, or sign out.

import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useIsFocused } from "expo-router";

import { TaskRow } from "@/components/task-row";
import { colors } from "@/constants/colors";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";

export default function Index() {
  // the tasks loaded from Supabase
  const [tasks, setTasks] = useState<Task[]>([]);

  // true only for the very first load, so the list does not flash a spinner after every change
  const [loading, setLoading] = useState(true);

  // an error message to show when something fails
  const [errorMessage, setErrorMessage] = useState("");

  // loads the tasks from Supabase (useCallback keeps it from being rebuilt on every render)
  const loadTasks = useCallback(async () => {
    // give up after 10 seconds, so the spinner can never run forever
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    // ask Supabase for the tasks, newest first (row level security only returns my own)
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false })
      .abortSignal(controller.signal);

    clearTimeout(timer);

    if (error) {
      console.error("Loading tasks failed:", error);
      setErrorMessage("Could not load your tasks. Please try again.");
    } else {
      setTasks(data as Task[]);
      setErrorMessage("");
    }
    setLoading(false);
  }, []);

  // true while this screen is the one the user is looking at
  const isFocused = useIsFocused();

  // loads the list every time the screen comes into view, so it is fresh after adding or editing a task
  // I use this instead of useFocusEffect, which did not run right after signing up
  useEffect(() => {
    if (isFocused) {
      // loading data when a screen opens is what this effect is for
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadTasks();
    }
  }, [isFocused, loadTasks]);

  // marks a task done, or back to to do
  async function toggleDone(task: Task) {
    let newStatus = "done";
    if (task.status === "done") {
      newStatus = "todo";
    }

    const { error } = await supabase.from("tasks").update({ status: newStatus }).eq("id", task.id);

    if (error) {
      console.error("Updating task failed:", error);
      setErrorMessage("Could not update the task. Please try again.");
      return;
    }

    // load the list again so it shows the change
    loadTasks();
  }

  // opens a task on the add and edit screen
  function openTask(task: Task) {
    router.push({ pathname: "/task-form", params: { id: task.id } });
  }

  // split the tasks into the two groups
  const todoTasks: Task[] = [];
  const doneTasks: Task[] = [];
  for (const task of tasks) {
    if (task.status === "done") {
      doneTasks.push(task);
    } else {
      todoTasks.push(task);
    }
  }

  // build one card for each task
  const todoRows = [];
  for (const task of todoTasks) {
    todoRows.push(
      <TaskRow key={task.id} task={task} onToggle={() => toggleDone(task)} onOpen={() => openTask(task)} />,
    );
  }
  const doneRows = [];
  for (const task of doneTasks) {
    doneRows.push(
      <TaskRow key={task.id} task={task} onToggle={() => toggleDone(task)} onOpen={() => openTask(task)} />,
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      {/* the title and the sign out button */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>My tasks</Text>
        <Pressable style={styles.signOutButton} onPress={() => supabase.auth.signOut()}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>

      {/* the two action buttons */}
      <View style={styles.actionRow}>
        <Pressable style={styles.addButton} onPress={() => router.push("/task-form")}>
          <Text style={styles.addButtonText}>Add task</Text>
        </Pressable>
        <Pressable style={styles.extractButton} onPress={() => router.push("/extract")}>
          <Text style={styles.extractButtonText}>Extract with AI</Text>
        </Pressable>
      </View>

      {/* an error message with a try again button */}
      {errorMessage !== "" && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable onPress={() => loadTasks()}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      )}

      {/* a spinner on the first load */}
      {loading && <ActivityIndicator color={colors.orange} style={styles.spinner} />}

      {/* a message when there are no tasks yet */}
      {!loading && errorMessage === "" && tasks.length === 0 && (
        <Text style={styles.emptyText}>No tasks yet. Add one or extract them with AI.</Text>
      )}

      {/* the lists of tasks */}
      <ScrollView contentContainerStyle={styles.list}>
        {todoRows.length > 0 && (
          <View style={styles.group}>
            <Text style={styles.groupTitle}>To do · {todoRows.length}</Text>
            {todoRows}
          </View>
        )}
        {doneRows.length > 0 && (
          <View style={styles.group}>
            <Text style={styles.groupTitle}>Done · {doneRows.length}</Text>
            {doneRows}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.white,
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.ink,
  },
  signOutButton: {
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  signOutText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.orange,
  },
  actionRow: {
    flexDirection: "row",
    gap: 12,
  },
  addButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.orange,
  },
  extractButton: {
    flex: 1,
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  extractButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.white,
  },
  errorBox: {
    gap: 8,
  },
  errorText: {
    fontSize: 14,
    color: colors.red,
  },
  retryText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.orange,
  },
  spinner: {
    marginTop: 24,
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    textAlign: "center",
    marginTop: 24,
  },
  list: {
    gap: 20,
    paddingBottom: 24,
  },
  group: {
    gap: 10,
  },
  groupTitle: {
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    color: colors.muted,
  },
});
