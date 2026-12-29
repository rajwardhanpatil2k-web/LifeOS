import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSelector } from "react-redux";
import { DAY_NAMES } from "../daySheet";
import { colors } from "../theme";
import { WAKE_QR_VALUE } from "../wakeAlarmConfig";
import { markWakeAlarmDismissed, stopWakeAlarmRinging } from "../wakeAlarm";

const HOLD_MS = 20_000;
const TICK_MS = 200;
const GRACE_MS = 700;

function leave(navigation) {
  try {
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
    return;
  } catch (_e) {}
  try {
    if (navigation.canGoBack()) navigation.goBack();
  } catch (_e) {}
}

export default function DayAlarmScreen({ navigation }) {
  const lifeDay = useSelector((state) => state.daySheet.lifeDay);
  const dayName = DAY_NAMES[lifeDay] || "Today";
  const [permission, requestPermission] = useCameraPermissions();
  const [heldMs, setHeldMs] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const lastSeenAt = useRef(0);
  const lastScanAt = useRef(0);
  const finishing = useRef(false);
  const asked = useRef(false);

  useEffect(() => {
    if (asked.current || !permission || permission.granted || permission.canAskAgain === false) return;
    asked.current = true;
    requestPermission();
  }, [permission, requestPermission]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => true);
    return () => sub.remove();
  }, []);

  const finish = useCallback(() => {
    if (finishing.current) return;
    finishing.current = true;
    markWakeAlarmDismissed();
    setDismissed(true);
    stopWakeAlarmRinging().catch(() => {}).finally(() => leave(navigation));
    setTimeout(() => leave(navigation), 400);
  }, [navigation]);

  useEffect(() => {
    if (dismissed) return undefined;
    const interval = setInterval(() => {
      const seenRecently = Date.now() - lastSeenAt.current < GRACE_MS;
      setHeldMs((prev) => (seenRecently ? Math.min(prev + TICK_MS, HOLD_MS) : 0));
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [dismissed]);

  useEffect(() => {
    if (heldMs >= HOLD_MS) finish();
  }, [heldMs, finish]);

  const onBarcodeScanned = useCallback(({ data }) => {
    if (finishing.current) return;
    const now = Date.now();
    if (now - lastScanAt.current < 150) return;
    lastScanAt.current = now;
    if (data === WAKE_QR_VALUE) lastSeenAt.current = now;
  }, []);

  const pct = Math.min(100, Math.round((heldMs / HOLD_MS) * 100));
  const secondsLeft = Math.max(0, Math.ceil((HOLD_MS - heldMs) / 1000));

  return (
    <View style={styles.page}>
      <Text style={styles.title}>{dayName}</Text>
      <Text style={styles.subtitle}>
        {dismissed
          ? "Alarm off."
          : "Hold the wake QR in the camera for 20 seconds. The alarm keeps ringing until the hold is finished."}
      </Text>
      <View style={styles.cameraWrap}>
        {dismissed ? (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionText}>Opening {dayName}.</Text>
          </View>
        ) : permission?.granted ? (
          <CameraView
            style={StyleSheet.absoluteFillObject}
            facing="back"
            active={!dismissed}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={onBarcodeScanned}
          />
        ) : (
          <View style={styles.permissionBox}>
            <Text style={styles.permissionText}>Camera access is required to scan the wake code.</Text>
          </View>
        )}
        <View style={styles.frame} />
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%` }]} />
      </View>
      <Text style={styles.progressLabel}>
        {dismissed ? "Taking you to the sheet" : heldMs > 0 ? `Holding steady · ${secondsLeft}s left` : "Point the camera at the wake code"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#1a0806", padding: 20, paddingTop: 56 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800", textAlign: "center" },
  subtitle: { color: "#f1b3ab", fontSize: 14, textAlign: "center", marginTop: 8, marginBottom: 18, lineHeight: 20 },
  cameraWrap: {
    flex: 1,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#000",
    borderWidth: 2,
    borderColor: colors.danger,
    marginBottom: 20,
  },
  permissionBox: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  permissionText: { color: colors.text, textAlign: "center", fontSize: 15, lineHeight: 22 },
  frame: {
    position: "absolute",
    top: "20%",
    left: "15%",
    right: "15%",
    bottom: "20%",
    borderWidth: 2,
    borderColor: colors.gold,
    borderRadius: 16,
  },
  progressTrack: { height: 10, borderRadius: 6, backgroundColor: "#3a1512", overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: colors.gold },
  progressLabel: { color: colors.text, textAlign: "center", marginTop: 12, fontSize: 13, fontWeight: "600" },
});
