// task-row.tsx
// One task card in the list: checkbox, title, description, priority chip and due date.
// Tapping the checkbox marks the task done. Tapping the rest of the card opens it for editing.

import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, priorities } from "@/constants/colors";
import { formatDueDate } from "@/lib/dates";
import type { Task } from "@/lib/types";

type Props = {
  task: Task;
  onToggle: () => void;
  onOpen: () => void;
};

export function TaskRow({ task, onToggle, onOpen }: Props) {
  const isDone = task.status === "done";

  // find the label and colors for this task's priority, medium if nothing matches
  let priority = priorities[1];
  for (const item of priorities) {
    if (item.value === task.priority) {
      priority = item;
    }
  }

  // the due date text, or "No deadline"
  let dueText = "No deadline";
  if (task.deadline) {
    dueText = "Due " + formatDueDate(task.deadline);
  }

  // done tasks look different: grey card, orange checkbox, title with a line through it
  let cardStyle = styles.card;
  let boxStyle = styles.box;
  let titleStyle = styles.title;
  if (isDone) {
    cardStyle = styles.cardDone;
    boxStyle = styles.boxDone;
    titleStyle = styles.titleDone;
  }

  return (
    // the whole card opens the task for editing
    <Pressable style={cardStyle} onPress={onOpen}>
      {/* the checkbox, a bigger tap area around a small box */}
      <Pressable
        style={styles.checkboxArea}
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isDone }}
        accessibilityLabel={"Mark " + task.title + " as done"}
      >
        <View style={boxStyle}>{isDone && <Text style={styles.checkMark}>✓</Text>}</View>
      </Pressable>

      <View style={styles.content}>
        <Text style={titleStyle}>{task.title}</Text>

        {/* the description, only shown when there is one */}
        {task.description !== "" && <Text style={styles.description}>{task.description}</Text>}

        {/* the priority chip and the due date */}
        <View style={styles.meta}>
          <View style={[styles.chip, { backgroundColor: priority.backgroundColor }]}>
            <Text style={[styles.chipText, { color: priority.textColor }]}>{priority.label}</Text>
          </View>
          <Text style={styles.dueText}>{dueText}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingLeft: 4,
    paddingRight: 14,
    backgroundColor: colors.white,
  },
  cardDone: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: 10,
    paddingLeft: 4,
    paddingRight: 14,
    backgroundColor: colors.lightGrey,
  },
  checkboxArea: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  box: {
    width: 26,
    height: 26,
    borderWidth: 2,
    borderColor: colors.inputBorder,
    borderRadius: 8,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  boxDone: {
    width: 26,
    height: 26,
    borderWidth: 2,
    borderColor: colors.orange,
    borderRadius: 8,
    backgroundColor: colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  checkMark: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.white,
  },
  content: {
    flex: 1,
    gap: 6,
    paddingTop: 10,
    paddingBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 21,
    color: colors.ink,
  },
  titleDone: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 21,
    color: colors.muted,
    textDecorationLine: "line-through",
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  chip: {
    paddingVertical: 2,
    paddingHorizontal: 9,
    borderRadius: 999,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  dueText: {
    fontSize: 13,
    color: colors.muted,
  },
});
