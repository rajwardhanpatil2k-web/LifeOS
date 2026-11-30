import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatSheetTitle, lifeDate } from "../daySheet";
import { DARK_COLORS as colors } from "../theme";
import { markWakeAlarmDismissed, stopWakeAlarmRinging } from "../wakeAlarm";

export default function DayAlarmScreen({ navigation }) {
  const title = useMemo(() => formatSheetTitle(lifeDate()), []);

  async function stop() {
    markWakeAlarmDismissed();
    await stopWakeAlarmRinging().catch(() => {});
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate("DaySheet");
  }

  return (
    <View style={styles.page}>
      <Text style={styles.kicker}>1:00 AM</Text>
      <Text style={styles.title}>New day</Text>
      <Text style={styles.day}>{title}</Text>
      <Text style={styles.hint}>The sheet is now this day. Stop the alarm when you are ready.</Text>
      <Pressable style={styles.button} onPress={stop}>
        <Text style={styles.buttonText}>Stop</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: "center",
    padding: 28,
  },
  kicker: { color: colors.gold, fontSize: 13, fontWeight: "700", letterSpacing: 0.8 },
  title: { color: colors.text, fontSize: 40, fontWeight: "700", marginTop: 8 },
  day: { color: colors.text, fontSize: 20, fontWeight: "600", marginTop: 12 },
  hint: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 12 },
  button: {
    marginTop: 28,
    backgroundColor: colors.gold,
    borderRadius: 12,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: "#1a1408", fontSize: 17, fontWeight: "700" },
});
