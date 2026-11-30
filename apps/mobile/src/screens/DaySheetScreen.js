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
import { DAY_SHORT, formatSheetTitle, lifeDate, weekdayIndex, weekKeys } from "../daySheet";
import {
  addTask,
  deleteTask,
  editTask,
  hydrateDaySheet,
  persistDaySheet,
  rollLifeDate,
  selectDate,
  toggleTask,
} from "../daySheetSlice";
import { DARK_COLORS } from "../theme";
import { isWakeAlarmAvailable, isWakeAlarmRinging, scheduleDailyWakeAlarm, wasWakeAlarmJustDismissed } from "../wakeAlarm";
import { requestNotificationAccess } from "../ensureWakePermissions";

export default function DaySheetScreen({ navigation }) {
  const dispatch = useDispatch();
  const colors = DARK_COLORS;
  const styles = useMemo(() => createStyles(colors), [colors]);
  const status = useSelector((state) => state.daySheet.status);
  const selectedDate = useSelector((state) => state.daySheet.selectedDate);
  const currentLifeDate = useSelector((state) => state.daySheet.lifeDate);
  const tasks = useSelector((state) => state.daySheet.byDate[selectedDate] || []);
  const byDate = useSelector((state) => state.daySheet.byDate);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const days = useMemo(() => weekKeys(currentLifeDate), [currentLifeDate]);

  useEffect(() => {
    dispatch(hydrateDaySheet());
  }, [dispatch]);

  useEffect(() => {
    if (status !== "ready") return undefined;
    requestNotificationAccess().catch(() => {});
    if (isWakeAlarmAvailable()) scheduleDailyWakeAlarm("01:00").catch(() => {});
    const timer = setInterval(() => {
      dispatch(rollLifeDate());
      if (wasWakeAlarmJustDismissed() || !navigation.isFocused()) return;
      isWakeAlarmRinging()
        .then((ringing) => {
          if (ringing) navigation.navigate("DayAlarm");
        })
        .catch(() => {});
    }, 15000);
    return () => clearInterval(timer);
  }, [dispatch, navigation, status]);

  useEffect(() => {
    if (status !== "ready") return;
    dispatch(persistDaySheet(byDate));
  }, [byDate, dispatch, status]);

  function saveNew() {
    const title = draft.trim();
    if (!title) return;
    dispatch(addTask({ date: selectedDate, title }));
    setDraft("");
  }

  function saveEdit(id) {
    const title = editingText.trim();
    if (title) dispatch(editTask({ date: selectedDate, id, title }));
    setEditingId(null);
    setEditingText("");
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
        <Text style={styles.title}>{formatSheetTitle(selectedDate)}</Text>
        <Text style={styles.hint}>
          Empty until you add a task. At 1:00 AM the sheet moves to the new day and the alarm rings.
        </Text>
        <View style={styles.week}>
          {days.map((key) => {
            const active = key === selectedDate;
            const today = key === lifeDate();
            return (
              <Pressable
                key={key}
                style={[styles.day, active && styles.dayOn]}
                onPress={() => dispatch(selectDate(key))}
              >
                <Text style={[styles.dayLabel, active && styles.dayLabelOn]}>{DAY_SHORT[weekdayIndex(key)]}</Text>
                <Text style={[styles.dayNum, today && !active && { color: colors.gold }]}>{Number(key.slice(-2))}</Text>
              </Pressable>
            );
          })}
        </View>

        {tasks.length === 0 ? <Text style={styles.empty}>Nothing on this day yet.</Text> : null}
        {tasks.map((task) => (
          <View key={task.id} style={styles.card}>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: task.done }}
              onPress={() => dispatch(toggleTask({ date: selectedDate, id: task.id }))}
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
            <Pressable onPress={() => dispatch(deleteTask({ date: selectedDate, id: task.id }))} hitSlop={8}>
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
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.line,
    },
    dayOn: { backgroundColor: colors.gold, borderColor: colors.gold },
    dayLabel: { color: colors.muted, fontSize: 11, fontWeight: "700" },
    dayLabelOn: { color: "#1a1408" },
    dayNum: { color: colors.text, fontSize: 14, fontWeight: "700", marginTop: 2 },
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
  });
}
