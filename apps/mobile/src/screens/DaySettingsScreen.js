import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { DAY_NAMES, clockValue, formatClock, nextAlarmAt, parseClock } from "../daySheet";
import { saveDaySheetNow, setAlarmRepeat, setAlarmTime, setDayChangeTime, setThemeMode } from "../daySheetSlice";
import { getColors } from "../theme";

export default function DaySettingsScreen() {
  const dispatch = useDispatch();
  const themeMode = useSelector((state) => state.daySheet.themeMode);
  const dayChangeTime = useSelector((state) => state.daySheet.dayChangeTime);
  const alarmTime = useSelector((state) => state.daySheet.alarmTime);
  const alarmRepeat = useSelector((state) => state.daySheet.alarmRepeat);
  const alarmArmed = useSelector((state) => state.daySheet.alarmArmed);
  const colors = getColors(themeMode);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const dayClock = parseClock(dayChangeTime);
  const alarmClock = parseClock(alarmTime);
  const nextRing = new Date(nextAlarmAt(new Date(), alarmTime));
  const nextRingDay = DAY_NAMES[nextRing.getDay()];
  const [saveLabel, setSaveLabel] = useState("Save");

  useEffect(() => {
    setSaveLabel("Save");
  }, [alarmRepeat, alarmTime, dayChangeTime, themeMode]);

  async function save() {
    setSaveLabel("Saving…");
    const result = await dispatch(saveDaySheetNow());
    setSaveLabel(saveDaySheetNow.fulfilled.match(result) ? "Saved" : "Not saved");
  }

  function shiftDay(part, delta) {
    const hour = part === "hour" ? dayClock.hour + delta : dayClock.hour;
    const minute = part === "minute" ? dayClock.minute + delta : dayClock.minute;
    dispatch(setDayChangeTime(clockValue(hour, minute)));
  }

  function shiftAlarm(part, delta) {
    const hour = part === "hour" ? alarmClock.hour + delta : alarmClock.hour;
    const minute = part === "minute" ? alarmClock.minute + delta : alarmClock.minute;
    dispatch(setAlarmTime(clockValue(hour, minute)));
  }

  return (
    <View style={styles.page}>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.kicker}>Settings</Text>
      <Text style={styles.title}>Appearance, sheet, and alarm</Text>

      <Text style={styles.section}>Appearance</Text>
      <View style={styles.row}>
        <Choice label="Dark" active={themeMode !== "light"} onPress={() => dispatch(setThemeMode("dark"))} styles={styles} />
        <Choice label="Light" active={themeMode === "light"} onPress={() => dispatch(setThemeMode("light"))} styles={styles} />
      </View>

      <Text style={styles.section}>When the sheet changes</Text>
      <View style={styles.card}>
        <Text style={styles.clock}>{formatClock(dayChangeTime)}</Text>
        <Text style={styles.note}>Switches the weekday list. This does not ring.</Text>
        <View style={styles.stepRow}>
          <Stepper label="Hour" onDown={() => shiftDay("hour", -1)} onUp={() => shiftDay("hour", 1)} styles={styles} />
          <Stepper label="Minute" onDown={() => shiftDay("minute", -1)} onUp={() => shiftDay("minute", 1)} styles={styles} />
        </View>
      </View>

      <Text style={styles.section}>Alarm time</Text>
      <View style={styles.card}>
        <Text style={styles.clock}>{formatClock(alarmTime)}</Text>
        <Text style={styles.note}>Rings at this time. This does not change the weekday.</Text>
        <View style={styles.stepRow}>
          <Stepper label="Hour" onDown={() => shiftAlarm("hour", -1)} onUp={() => shiftAlarm("hour", 1)} styles={styles} />
          <Stepper label="Minute" onDown={() => shiftAlarm("minute", -1)} onUp={() => shiftAlarm("minute", 1)} styles={styles} />
        </View>
      </View>

      <Text style={styles.section}>When it rings</Text>
      <View style={styles.card}>
        <Choice
          label="Every day"
          detail="Rings at the alarm time every day. The sheet still changes on its own clock."
          active={alarmRepeat === "everyday"}
          onPress={() => dispatch(setAlarmRepeat("everyday"))}
          styles={styles}
          block
        />
        <Choice
          label="Next day only"
          detail={
            alarmRepeat === "next" && !alarmArmed
              ? "That ring already happened. Choose this again to arm the following day."
              : `Rings once, on ${nextRingDay} at ${formatClock(alarmTime)}, then turns off.`
          }
          active={alarmRepeat === "next" && alarmArmed}
          onPress={() => dispatch(setAlarmRepeat("next"))}
          styles={styles}
          block
        />
      </View>
    </ScrollView>
      <View style={styles.saveBar}>
        <Pressable style={styles.save} onPress={save}>
          <Text style={styles.saveText}>{saveLabel}</Text>
        </Pressable>
        {saveLabel === "Saved" ? (
          <Text style={styles.savedNote}>Saved on this phone. The list, the sheet time, and the alarm time stay here.</Text>
        ) : null}
      </View>
    </View>
  );
}

function Choice({ label, detail, active, onPress, styles, block = false }) {
  return (
    <Pressable style={[styles.choice, block && styles.choiceBlock, active && styles.choiceOn]} onPress={onPress}>
      <Text style={[styles.choiceLabel, active && styles.choiceLabelOn]}>{label}</Text>
      {detail ? <Text style={[styles.choiceDetail, active && styles.choiceDetailOn]}>{detail}</Text> : null}
    </Pressable>
  );
}

function Stepper({ label, onDown, onUp, styles }) {
  return (
    <View style={styles.stepper}>
      <Text style={styles.stepLabel}>{label}</Text>
      <View style={styles.stepButtons}>
        <Pressable style={styles.stepButton} onPress={onDown}>
          <Text style={styles.stepButtonText}>−</Text>
        </Pressable>
        <Pressable style={styles.stepButton} onPress={onUp}>
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(colors) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: colors.bg },
    content: { padding: 20, paddingBottom: 16 },
    kicker: { color: colors.gold, fontSize: 12, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" },
    title: { color: colors.text, fontSize: 28, fontWeight: "700", marginTop: 6 },
    section: { color: colors.muted, fontSize: 13, fontWeight: "700", marginTop: 22, marginBottom: 8 },
    row: { flexDirection: "row", gap: 10 },
    card: {
      backgroundColor: colors.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.line,
      padding: 16,
      gap: 12,
    },
    clock: { color: colors.text, fontSize: 32, fontWeight: "700" },
    note: { color: colors.muted, fontSize: 14, lineHeight: 20 },
    stepRow: { flexDirection: "row", gap: 12 },
    stepper: { flex: 1 },
    stepLabel: { color: colors.muted, fontSize: 12, fontWeight: "700", marginBottom: 8 },
    stepButtons: { flexDirection: "row", gap: 8 },
    stepButton: {
      flex: 1,
      backgroundColor: colors.bg,
      borderRadius: 12,
      minHeight: 44,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.line,
    },
    stepButtonText: { color: colors.text, fontSize: 22, fontWeight: "700" },
    choice: {
      flex: 1,
      backgroundColor: colors.card,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.line,
      padding: 14,
    },
    choiceBlock: { backgroundColor: colors.bg },
    choiceOn: { backgroundColor: colors.gold, borderColor: colors.gold },
    choiceLabel: { color: colors.text, fontSize: 16, fontWeight: "700" },
    choiceLabelOn: { color: "#1a1408" },
    choiceDetail: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 4 },
    choiceDetailOn: { color: "#3d3424" },
    saveBar: {
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 12,
      borderTopWidth: 1,
      borderTopColor: colors.line,
      backgroundColor: colors.bg,
    },
    save: {
      backgroundColor: colors.gold,
      borderRadius: 14,
      minHeight: 52,
      alignItems: "center",
      justifyContent: "center",
    },
    saveText: { color: "#1a1408", fontSize: 17, fontWeight: "700" },
    savedNote: { color: colors.success, fontSize: 14, lineHeight: 20, marginTop: 8 },
  });
}
