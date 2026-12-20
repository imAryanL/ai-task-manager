// review-card.tsx
// One card on the review screen. It shows a task that the AI found, and the user can
// change the title, description, priority and deadline, or remove the task, before saving.

import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";

import { colors, priorities } from "@/constants/colors";
import { formatFullDate, fromDateText, toDateText } from "@/lib/dates";
import type { ReviewTask } from "@/lib/types";

type Props = {
  task: ReviewTask;
  // true when the date picker of this card is open
  pickerOpen: boolean;
  // Partial means only some of the fields, the ones that changed
  onChange: (changes: Partial<ReviewTask>) => void;
  onRemove: () => void;
  onOpenPicker: () => void;
  onClosePicker: () => void;
};

export function ReviewCard({ task, pickerOpen, onChange, onRemove, onOpenPicker, onClosePicker }: Props) {
  // runs when the user picks a date (or closes the picker without picking)
  function handleDateChange(event: DateTimePickerEvent, selected?: Date) {
    onClosePicker();
    if (event.type === "set" && selected) {
      onChange({ deadline: toDateText(selected) });
    }
  }

  // build the three priority buttons
  const priorityButtons = [];
  for (const item of priorities) {
    let buttonStyle = styles.priorityButton;
    let textStyle = styles.priorityText;
    if (task.priority === item.value) {
      buttonStyle = styles.priorityButtonSelected;
      textStyle = styles.priorityTextSelected;
    }

    priorityButtons.push(
      <Pressable
        key={item.value}
        style={buttonStyle}
        onPress={() => onChange({ priority: item.value })}
        accessibilityState={{ selected: task.priority === item.value }}
      >
        <Text style={textStyle}>{item.label}</Text>
      </Pressable>,
    );
  }

  // the text on the deadline field, and the date the picker starts on
  let deadlineText = "No deadline";
  let pickerDate = new Date();
  if (task.deadline) {
    deadlineText = formatFullDate(task.deadline);
    pickerDate = fromDateText(task.deadline);
  }

  return (
    <View style={styles.card}>
      {/* the title and description boxes */}
      <TextInput
        style={styles.titleInput}
        value={task.title}
        onChangeText={(newTitle) => onChange({ title: newTitle })}
        placeholder="Title"
        accessibilityLabel="Title"
      />
      <TextInput
        style={styles.descriptionInput}
        value={task.description}
        onChangeText={(newDescription) => onChange({ description: newDescription })}
        placeholder="Description (optional)"
        accessibilityLabel="Description"
      />

      {/* the priority buttons */}
      <View style={styles.priorityRow}>{priorityButtons}</View>

      {/* the deadline field and the Clear button */}
      <View style={styles.deadlineRow}>
        <Pressable style={styles.deadlineField} onPress={onOpenPicker}>
          <Text style={styles.deadlineText}>{deadlineText}</Text>
        </Pressable>
        {task.deadline !== null && (
          <Pressable style={styles.textButton} onPress={() => onChange({ deadline: null })}>
            <Text style={styles.textButtonText}>Clear</Text>
          </Pressable>
        )}
      </View>

      {/* the date picker, only open after tapping the deadline field */}
      {pickerOpen && (
        <DateTimePicker
          value={pickerDate}
          mode="date"
          display={Platform.OS === "ios" ? "inline" : "default"}
          accentColor={colors.orange}
          onChange={handleDateChange}
        />
      )}

      {/* the button that removes this task from the list */}
      <Pressable style={styles.removeButton} onPress={onRemove}>
        <Text style={styles.removeText}>Remove</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: colors.white,
  },
  titleInput: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
    backgroundColor: colors.white,
  },
  descriptionInput: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  priorityRow: {
    flexDirection: "row",
    gap: 6,
  },
  priorityButton: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  priorityButtonSelected: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: colors.orange,
    borderRadius: 8,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  priorityText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.ink,
  },
  priorityTextSelected: {
    fontSize: 14,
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
    height: 44,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  deadlineText: {
    fontSize: 15,
    color: colors.ink,
  },
  textButton: {
    minHeight: 44,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  textButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.orange,
  },
  removeButton: {
    alignSelf: "flex-end",
    minHeight: 40,
    paddingHorizontal: 4,
    justifyContent: "center",
  },
  removeText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.red,
  },
});
