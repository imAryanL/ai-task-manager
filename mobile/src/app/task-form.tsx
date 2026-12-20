// task-form.tsx
// The add and edit task screen.
// With no id it adds a new task. With an id (from the task list) it loads that task for editing.
// The user can change the title, description, priority and deadline, then save, or delete the task.

import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";

import { colors, priorities } from "@/constants/colors";
import { formatFullDate, fromDateText, toDateText } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";

export default function TaskForm() {
  // the id of the task to edit, it is empty when adding a new task
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = id !== undefined;

  // the values in the form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [deadline, setDeadline] = useState<string | null>(null);

  // true while the date picker is open
  const [showPicker, setShowPicker] = useState(false);

  // true while an existing task is loading
  const [loadingTask, setLoadingTask] = useState(isEditing);

  // true while saving or deleting
  const [busy, setBusy] = useState(false);

  // an error message to show above the buttons
  const [errorMessage, setErrorMessage] = useState("");

  // when editing, load the task from Supabase and fill in the form
  useEffect(() => {
    if (!isEditing) {
      return;
    }

    async function loadTask() {
      const { data, error } = await supabase.from("tasks").select("*").eq("id", id).single();

      if (error) {
        console.error("Loading task failed:", error);
        setErrorMessage("Could not load this task. Please go back and try again.");
      } else {
        const task = data as Task;
        setTitle(task.title);
        setDescription(task.description);
        setPriority(task.priority);
        setDeadline(task.deadline);
      }
      setLoadingTask(false);
    }

    loadTask();
  }, [id, isEditing]);

  // opens the date picker, and closes the keyboard so it does not cover the picker
  function openPicker() {
    Keyboard.dismiss();
    setShowPicker(true);
  }

  // runs when the user picks a date (or closes the picker without picking)
  function handleDateChange(event: DateTimePickerEvent, selected?: Date) {
    setShowPicker(false);
    if (event.type === "set" && selected) {
      setDeadline(toDateText(selected));
    }
  }

  // saves the task, a new one or the changes to an existing one
  async function handleSave() {
    if (title.trim() === "") {
      setErrorMessage("Please enter a title.");
      return;
    }

    setBusy(true);
    setErrorMessage("");

    // the values to save, user_id is filled in by the database
    const values = {
      title: title.trim(),
      description: description.trim(),
      priority: priority,
      deadline: deadline,
    };

    let error;
    if (isEditing) {
      const result = await supabase.from("tasks").update(values).eq("id", id);
      error = result.error;
    } else {
      const result = await supabase.from("tasks").insert(values);
      error = result.error;
    }

    if (error) {
      console.error("Saving task failed:", error);
      setErrorMessage("Could not save the task. Please try again.");
      setBusy(false);
      return;
    }

    // go back to the list, it reloads itself
    router.back();
  }

  // deletes the task, called after the user confirms
  async function deleteTask() {
    setBusy(true);
    setErrorMessage("");

    const { error } = await supabase.from("tasks").delete().eq("id", id);

    if (error) {
      console.error("Deleting task failed:", error);
      setErrorMessage("Could not delete the task. Please try again.");
      setBusy(false);
      return;
    }

    router.back();
  }

  // asks "are you sure?" before deleting
  function confirmDelete() {
    Alert.alert("Delete this task?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: deleteTask },
    ]);
  }

  // build the three priority buttons
  const priorityButtons = [];
  for (const item of priorities) {
    let buttonStyle = styles.priorityButton;
    let textStyle = styles.priorityText;
    if (priority === item.value) {
      buttonStyle = styles.priorityButtonSelected;
      textStyle = styles.priorityTextSelected;
    }

    priorityButtons.push(
      <Pressable
        key={item.value}
        style={buttonStyle}
        onPress={() => setPriority(item.value)}
        accessibilityState={{ selected: priority === item.value }}
      >
        <Text style={textStyle}>{item.label}</Text>
      </Pressable>,
    );
  }

  // the text on the deadline field, and the date the picker starts on
  let deadlineText = "No deadline";
  let pickerDate = new Date();
  if (deadline) {
    deadlineText = formatFullDate(deadline);
    pickerDate = fromDateText(deadline);
  }

  // the words on the screen and the save button
  let screenTitle = "Add task";
  let saveLabel = "Add task";
  if (isEditing) {
    screenTitle = "Edit task";
    saveLabel = "Save changes";
  }
  if (busy) {
    saveLabel = "Please wait...";
  }

  // the save button looks faded while busy
  let saveButtonStyle = styles.saveButton;
  if (busy) {
    saveButtonStyle = styles.saveButtonBusy;
  }

  // while an existing task loads, show a spinner
  if (loadingTask) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator color={colors.orange} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* moves the form up when the keyboard opens */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* the title and the cancel button */}
          <View style={styles.headerRow}>
            <Text style={styles.screenTitle}>{screenTitle}</Text>
            <Pressable style={styles.cancelButton} onPress={() => router.back()}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>

          {/* the title box */}
          <View style={styles.field}>
            <Text style={styles.label}>Title</Text>
            <TextInput style={styles.input} value={title} onChangeText={setTitle} />
          </View>

          {/* the description box, it can have several lines */}
          <View style={styles.field}>
            <Text style={styles.label}>Description</Text>
            <TextInput
              style={styles.descriptionInput}
              value={description}
              onChangeText={setDescription}
              multiline
            />
          </View>

          {/* the three priority buttons */}
          <View style={styles.field}>
            <Text style={styles.label}>Priority</Text>
            <View style={styles.priorityRow}>{priorityButtons}</View>
          </View>

          {/* the deadline: tap the field to open the date picker, Clear removes the date */}
          <View style={styles.field}>
            <Text style={styles.label}>Deadline (optional)</Text>
            <View style={styles.deadlineRow}>
              <Pressable style={styles.deadlineField} onPress={openPicker}>
                <Text style={styles.deadlineText}>{deadlineText}</Text>
              </Pressable>
              {deadline !== null && (
                <Pressable style={styles.clearButton} onPress={() => setDeadline(null)}>
                  <Text style={styles.cancelText}>Clear</Text>
                </Pressable>
              )}
            </View>
            {showPicker && (
              <DateTimePicker
                value={pickerDate}
                mode="date"
                display={Platform.OS === "ios" ? "inline" : "default"}
                accentColor={colors.orange}
                onChange={handleDateChange}
              />
            )}
          </View>

          {/* the error message, only shown when there is one */}
          {errorMessage !== "" && <Text style={styles.error}>{errorMessage}</Text>}

          {/* the save button */}
          <Pressable style={saveButtonStyle} onPress={handleSave} disabled={busy}>
            <Text style={styles.saveText}>{saveLabel}</Text>
          </Pressable>

          {/* the delete button, only when editing */}
          {isEditing && (
            <Pressable style={styles.deleteButton} onPress={confirmDelete} disabled={busy}>
              <Text style={styles.deleteText}>Delete task</Text>
            </Pressable>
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
  centered: {
    flex: 1,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  form: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.ink,
  },
  cancelButton: {
    minHeight: 44,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.orange,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  descriptionInput: {
    height: 104,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
    backgroundColor: colors.white,
    textAlignVertical: "top",
  },
  priorityRow: {
    flexDirection: "row",
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  priorityButtonSelected: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  priorityText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  priorityTextSelected: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.white,
  },
  deadlineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deadlineField: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  deadlineText: {
    fontSize: 16,
    color: colors.ink,
  },
  clearButton: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  error: {
    fontSize: 14,
    color: colors.red,
  },
  saveButton: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonBusy: {
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.6,
  },
  saveText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.white,
  },
  deleteButton: {
    height: 48,
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.red,
  },
});
