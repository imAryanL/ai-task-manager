// extract.tsx
// The extract screen. It has two stages:
// 1. Input: the user pastes messy text and taps Extract. The text goes to the extract-tasks
//    Edge Function, which asks the AI to find the tasks.
// 2. Review: the tasks the AI found are shown as cards. The user can edit or remove them.
//    Nothing is saved until the user taps Save.

import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { FunctionsHttpError } from "@supabase/supabase-js";

import { ReviewCard } from "@/components/review-card";
import { colors } from "@/constants/colors";
import { toDateText } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { ReviewTask } from "@/lib/types";

// the example sentence from the take home brief
const EXAMPLE_TEXT =
  "Tomorrow I need to review the marketing report, schedule a meeting with Peter, and fix the authentication bug by Friday. The bug is the highest priority.";

// the same limit as the Edge Function
const MAX_TEXT_LENGTH = 2000;

// turns an error from the Edge Function into a short message for the user
async function getErrorMessage(error: unknown): Promise<string> {
  // the function ran and sent back an error, its message is in the body
  if (error instanceof FunctionsHttpError) {
    try {
      const body = await error.context.json();
      if (body.error) {
        return body.error;
      }
    } catch {
      // the body was not JSON, so I use the general message below
    }
    return "The server had a problem. Please try again.";
  }

  // the function could not be reached at all
  return "Could not reach the server. Check your internet connection and try again.";
}

export default function Extract() {
  // which stage the screen is in
  const [stage, setStage] = useState<"input" | "review">("input");

  // the text the user pasted
  const [text, setText] = useState("");

  // the tasks the AI found, shown as cards on the review stage
  const [reviewTasks, setReviewTasks] = useState<ReviewTask[]>([]);

  // the key of the card whose date picker is open, or null when none is open
  const [pickerKey, setPickerKey] = useState<string | null>(null);

  // true while waiting for the AI, and while saving
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);

  // an error message to show above the buttons
  const [errorMessage, setErrorMessage] = useState("");

  // sends the text to the AI and moves to the review stage
  async function handleExtract() {
    if (text.trim() === "") {
      setErrorMessage("Please enter some text.");
      return;
    }

    setExtracting(true);
    setErrorMessage("");

    // call the Edge Function, the date and timezone help the AI understand "tomorrow" and "Friday"
    const { data, error } = await supabase.functions.invoke("extract-tasks", {
      body: {
        text: text,
        today: toDateText(new Date()),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    });

    if (error) {
      // most of these are normal, like "No tasks found", so I only log it quietly
      console.log("Extract failed:", error);
      setErrorMessage(await getErrorMessage(error));
      setExtracting(false);
      return;
    }

    // check the answer really has a list of tasks
    if (!data || !Array.isArray(data.tasks)) {
      setErrorMessage("The AI gave an unexpected answer. Please try again.");
      setExtracting(false);
      return;
    }

    // turn each task from the AI into a review card
    const newTasks: ReviewTask[] = [];
    let index = 0;
    for (const task of data.tasks) {
      newTasks.push({
        key: "task-" + index,
        title: task.title,
        description: task.description,
        priority: task.priority,
        deadline: task.deadline,
      });
      index = index + 1;
    }

    setReviewTasks(newTasks);
    setStage("review");
    setExtracting(false);
  }

  // changes some fields of one card
  function updateTask(key: string, changes: Partial<ReviewTask>) {
    const newList: ReviewTask[] = [];
    for (const task of reviewTasks) {
      if (task.key === key) {
        // copy the task, then put the changes on top
        newList.push({ ...task, ...changes });
      } else {
        newList.push(task);
      }
    }
    setReviewTasks(newList);
  }

  // removes one card
  function removeTask(key: string) {
    const newList: ReviewTask[] = [];
    for (const task of reviewTasks) {
      if (task.key !== key) {
        newList.push(task);
      }
    }
    setReviewTasks(newList);
  }

  // saves all the cards as new tasks in one go
  async function handleSave() {
    // every task needs a title
    for (const task of reviewTasks) {
      if (task.title.trim() === "") {
        setErrorMessage("Every task needs a title.");
        return;
      }
    }

    setSaving(true);
    setErrorMessage("");

    // the rows to save, user_id is filled in by the database
    const rows = [];
    for (const task of reviewTasks) {
      rows.push({
        title: task.title.trim(),
        description: task.description.trim(),
        priority: task.priority,
        deadline: task.deadline,
      });
    }

    const { error } = await supabase.from("tasks").insert(rows);

    if (error) {
      console.error("Saving tasks failed:", error);
      setErrorMessage("Could not save the tasks. Please try again.");
      setSaving(false);
      return;
    }

    // go back to the list, it reloads itself
    router.back();
  }

  // the Back button: from review go back to the text, from the text leave the screen
  function handleBack() {
    setErrorMessage("");
    if (stage === "review") {
      setStage("input");
    } else {
      router.back();
    }
  }

  // the words on the extract button
  let extractLabel = "Extract tasks";
  if (extracting) {
    extractLabel = "Extracting...";
  }

  // the words on the save button
  const count = reviewTasks.length;
  let saveLabel = "Save " + count + " tasks";
  if (count === 1) {
    saveLabel = "Save 1 task";
  }
  if (saving) {
    saveLabel = "Saving...";
  }

  // the buttons look faded while busy
  let extractButtonStyle = styles.mainButton;
  if (extracting) {
    extractButtonStyle = styles.mainButtonBusy;
  }
  let saveButtonStyle = styles.mainButton;
  if (saving) {
    saveButtonStyle = styles.mainButtonBusy;
  }

  // the screen title and the text under it
  let screenTitle = "Extract tasks";
  let introText = "Paste any messy text. AI finds the tasks in it. You review and edit them before anything is saved.";
  if (stage === "review") {
    screenTitle = "Review tasks";
    introText = count + " tasks found. Edit anything, remove what you don't want, then save.";
    if (count === 1) {
      introText = "1 task found. Edit anything, remove it if you don't want it, then save.";
    }
    if (count === 0) {
      introText = "You removed every task. Go back to try again.";
    }
  }

  // build one card for each task
  const cards = [];
  for (const task of reviewTasks) {
    cards.push(
      <ReviewCard
        key={task.key}
        task={task}
        pickerOpen={pickerKey === task.key}
        onChange={(changes) => updateTask(task.key, changes)}
        onRemove={() => removeTask(task.key)}
        onOpenPicker={() => setPickerKey(task.key)}
        onClosePicker={() => setPickerKey(null)}
      />,
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* moves the content up when the keyboard opens */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* the title and the back button */}
          <View style={styles.headerRow}>
            <Text style={styles.title}>{screenTitle}</Text>
            <Pressable style={styles.backButton} onPress={handleBack}>
              <Text style={styles.backText}>Back</Text>
            </Pressable>
          </View>

          <Text style={styles.intro}>{introText}</Text>

          {/* stage 1: the text box, the example button and the extract button */}
          {stage === "input" && (
            <View style={styles.section}>
              <View style={styles.field}>
                <Text style={styles.label}>Your text</Text>
                <TextInput
                  style={styles.textInput}
                  value={text}
                  onChangeText={setText}
                  multiline
                  maxLength={MAX_TEXT_LENGTH}
                />
                <View style={styles.counterRow}>
                  <Pressable style={styles.exampleButton} onPress={() => setText(EXAMPLE_TEXT)}>
                    <Text style={styles.exampleText}>Use example</Text>
                  </Pressable>
                  <Text style={styles.counter}>
                    {text.length} / {MAX_TEXT_LENGTH}
                  </Text>
                </View>
              </View>

              {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

              <Pressable style={extractButtonStyle} onPress={handleExtract} disabled={extracting}>
                <View style={styles.buttonContent}>
                  {/* the spinner only shows while I wait for the AI */}
                  {extracting && <ActivityIndicator color={colors.white} />}
                  <Text style={styles.mainButtonText}>{extractLabel}</Text>
                </View>
              </Pressable>
            </View>
          )}

          {/* stage 2: the cards and the save button */}
          {stage === "review" && (
            <View style={styles.section}>
              {cards}

              {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

              {count > 0 && (
                <Pressable style={saveButtonStyle} onPress={handleSave} disabled={saving}>
                  <Text style={styles.mainButtonText}>{saveLabel}</Text>
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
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
  backButton: {
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  backText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.orange,
  },
  intro: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
  },
  section: {
    gap: 16,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  textInput: {
    height: 200,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
    backgroundColor: colors.white,
    textAlignVertical: "top",
  },
  counterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  exampleButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: 10,
    justifyContent: "center",
  },
  exampleText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.orange,
  },
  counter: {
    fontSize: 13,
    color: colors.muted,
  },
  error: {
    fontSize: 14,
    color: colors.red,
  },
  mainButton: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  mainButtonBusy: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.6,
  },
  // puts the spinner and the button words side by side
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  mainButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
});
