import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { DAY_NAMES, DAY_SHORT, WEEKDAYS, formatClock } from "../daySheet";
import { addTask, deleteTask, editTask, saveDaySheetNow, selectDay, toggleTask } from "../daySheetSlice";
import { getColors } from "../theme";

const EMPTY_TASKS = [];

export default function DaySheetScreen() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.daySheet.status);
  const themeMode = useSelector((state) => state.daySheet.themeMode);
  const selectedDay = useSelector((state) => state.daySheet.selectedDay);
  const lifeDay = useSelector((state) => state.daySheet.lifeDay);
  const dayChangeTime = useSelector((state) => state.daySheet.dayChangeTime);
  const alarmTime = useSelector((state) => state.daySheet.alarmTime);
  const tasks = useSelector((state) => {
    const day = state.daySheet?.selectedDay;
    const rows = state.daySheet?.byDay?.[day];
    return Array.isArray(rows) ? rows : EMPTY_TASKS;
  });
  const colors = getColors(themeMode);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [saveLabel, setSaveLabel] = useState("Save");

  function saveNew() {
    const title = draft.trim();
    if (!title) return;
    dispatch(addTask({ day: selectedDay, title }));
    setDraft("");
  }

  function saveEdit(id) {
    const title = editingText.trim();
    if (title) dispatch(editTask({ day: selectedDay, id, title }));
    setEditingId(null);
    setEditingText("");
  }

  useEffect(() => {
    setSaveLabel("Save");
  }, [selectedDay, tasks]);

  async function saveAll() {
    const title = draft.trim();
    if (title) {
      dispatch(addTask({ day: selectedDay, title }));
      setDraft("");
    }
    if (editingId) {
      const edited = editingText.trim();
      if (edited) dispatch(editTask({ day: selectedDay, id: editingId, title: edited }));
      setEditingId(null);
      setEditingText("");
    }
    setSaveLabel("Saving…");
    const result = await dispatch(saveDaySheetNow());
    setSaveLabel(saveDaySheetNow.fulfilled.match(result) ? "Saved" : "Not saved");
  }

  if (status !== "ready") {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.kicker}>Day sheet</Text>
        <Text style={styles.title}>{DAY_NAMES[selectedDay]}</Text>
        <Text style={styles.hint}>
          Tasks stay on the weekday, not the date. The sheet changes at {formatClock(dayChangeTime)}. The alarm rings at {formatClock(alarmTime)}.
        </Text>
        <View style={styles.week}>
          {WEEKDAYS.map((day) => {
            const active = day === selectedDay;
            const today = day === lifeDay;
            return (
              <Pressable key={day} style={[styles.day, active && styles.dayOn]} onPress={() => dispatch(selectDay(day))}>
                <Text style={[styles.dayLabel, active && styles.dayLabelOn]}>{DAY_SHORT[day]}</Text>
                {today ? <View style={[styles.todayDot, active && styles.todayDotOn]} /> : <View style={styles.todayDotSpacer} />}
              </Pressable>
            );
          })}
        </View>

        <Pressable style={styles.save} onPress={saveAll}>
          <Text style={styles.saveText}>{saveLabel}</Text>
        </Pressable>
        {saveLabel === "Saved" ? <Text style={styles.savedNote}>Saved on this phone.</Text> : null}

        {tasks.length === 0 ? <Text style={styles.empty}>Nothing on {DAY_NAMES[selectedDay]} yet.</Text> : null}
        {tasks.map((task) => (
          <View key={task.id} style={styles.card}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: task.done }}
              onPress={() => dispatch(toggleTask({ day: selectedDay, id: task.id }))}
              style={[styles.box, task.done && styles.boxOn]}
            >
              {task.done ? <Text style={styles.tick}>✓</Text> : null}
            </Pressable>
            {editingId === task.id ? (
              <TextInput
                style={styles.edit}
                value={editingText}
                autoFocus
                onChangeText={setEditingText}
                onSubmitEditing={() => saveEdit(task.id)}
                onBlur={() => saveEdit(task.id)}
              />
            ) : (
              <Pressable
                style={styles.taskHit}
                onPress={() => {
                  setEditingId(task.id);
                  setEditingText(task.title);
                }}
              >
                <Text style={[styles.task, task.done && styles.taskDone]}>{task.title}</Text>
              </Pressable>
            )}
            <Pressable onPress={() => dispatch(deleteTask({ day: selectedDay, id: task.id }))} hitSlop={8}>
              <Text style={styles.delete}>Delete</Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={draft}
          placeholder="Add a task"
          placeholderTextColor={colors.muted2}
          onChangeText={setDraft}
          onSubmitEditing={saveNew}
          returnKeyType="done"
        />
        <Pressable style={styles.add} onPress={saveNew}>
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.bg },
    loading: { flex: 1, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" },
    content: { padding: 20, paddingBottom: 28 },
    kicker: { color: colors.gold, fontSize: 12, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
    title: { color: colors.text, fontSize: 28, fontWeight: "700", marginTop: 6 },
    hint: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 8 },
    week: { flexDirection: "row", gap: 6, marginTop: 18 },
    day: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 10,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.line,
    },
    dayOn: { backgroundColor: colors.gold, borderColor: colors.gold },
    dayLabel: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    dayLabelOn: { color: "#1a1408" },
    todayDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.gold, marginTop: 6 },
    todayDotOn: { backgroundColor: "#1a1408" },
    todayDotSpacer: { width: 5, height: 5, marginTop: 6 },
    empty: { color: colors.muted, fontSize: 15, marginTop: 22 },
    card: {
      marginTop: 12,
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.line,
      padding: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    box: {
      width: 24,
      height: 24,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: colors.muted,
      alignItems: "center",
      justifyContent: "center",
    },
    boxOn: { backgroundColor: colors.success, borderColor: colors.success },
    tick: { color: "#102018", fontWeight: "700" },
    taskHit: { flex: 1 },
    task: { color: colors.text, fontSize: 16, lineHeight: 22 },
    taskDone: { color: colors.muted, textDecorationLine: "line-through" },
    edit: {
      flex: 1,
      color: colors.text,
      fontSize: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.gold,
      paddingVertical: 2,
    },
    delete: { color: colors.danger, fontSize: 13, fontWeight: "700" },
    composer: {
      flexDirection: "row",
      gap: 10,
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: colors.line,
      backgroundColor: colors.bg,
    },
    input: {
      flex: 1,
      color: colors.text,
      backgroundColor: colors.card,
      borderColor: colors.line,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 16,
    },
    add: {
      backgroundColor: colors.gold,
      borderRadius: 12,
      paddingHorizontal: 16,
      alignItems: "center",
      justifyContent: "center",
    },
    addText: { color: "#1a1408", fontWeight: "700", fontSize: 16 },
    save: {
      marginTop: 18,
      backgroundColor: colors.gold,
      borderRadius: 14,
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
    },
    saveText: { color: "#1a1408", fontSize: 16, fontWeight: "700" },
    savedNote: { color: colors.success, fontSize: 14, marginTop: 8 },
  });
}
