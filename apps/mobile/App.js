import { useEffect, useMemo } from "react";
import { View } from "react-native";
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { Provider, useDispatch, useSelector } from "react-redux";
import * as Linking from "expo-linking";
import { StatusBar } from "expo-status-bar";
import { sheetStore } from "./src/sheetStore";
import DaySheetScreen from "./src/screens/DaySheetScreen";
import DaySettingsScreen from "./src/screens/DaySettingsScreen";
import DayAlarmScreen from "./src/screens/DayAlarmScreen";
import { hydrateDaySheet, persistDaySheet, rollLifeDay } from "./src/daySheetSlice";
import { getColors } from "./src/theme";
import { WAKE_DEEP_LINK_PATH } from "./src/wakeAlarmConfig";
import {
  cancelWakeAlarm,
  isWakeAlarmRinging,
  scheduleSheetAlarm,
  wasWakeAlarmJustDismissed,
} from "./src/wakeAlarm";
import { requestNotificationAccess } from "./src/ensureWakePermissions";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
export const navigationRef = createNavigationContainerRef();

const linking = {
  prefixes: [Linking.createURL("/"), "lifeos://"],
  config: {
    screens: {
      Main: "",
      DayAlarm: WAKE_DEEP_LINK_PATH,
    },
  },
};

function openAlarmIfRinging() {
  if (!navigationRef.isReady() || wasWakeAlarmJustDismissed()) return;
  isWakeAlarmRinging()
    .then((ringing) => {
      if (!ringing) return;
      if (navigationRef.getCurrentRoute()?.name !== "DayAlarm") navigationRef.navigate("DayAlarm");
    })
    .catch(() => {});
}

function SheetSync() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state.daySheet.status);
  const themeMode = useSelector((state) => state.daySheet.themeMode);
  const dayChangeTime = useSelector((state) => state.daySheet.dayChangeTime);
  const alarmTime = useSelector((state) => state.daySheet.alarmTime);
  const alarmRepeat = useSelector((state) => state.daySheet.alarmRepeat);
  const alarmArmed = useSelector((state) => state.daySheet.alarmArmed);
  const nextFireAt = useSelector((state) => state.daySheet.nextFireAt);
  const byDay = useSelector((state) => state.daySheet.byDay);

  useEffect(() => {
    dispatch(hydrateDaySheet());
  }, [dispatch]);

  useEffect(() => {
    if (status !== "ready") return;
    dispatch(persistDaySheet({ themeMode, dayChangeTime, alarmTime, alarmRepeat, alarmArmed, nextFireAt, byDay }));
  }, [alarmArmed, alarmRepeat, alarmTime, byDay, dayChangeTime, dispatch, nextFireAt, status, themeMode]);

  useEffect(() => {
    if (status !== "ready") return undefined;
    requestNotificationAccess().catch(() => {});
    if (!alarmArmed) {
      cancelWakeAlarm().catch(() => {});
    } else {
      scheduleSheetAlarm(alarmTime, alarmRepeat === "everyday").catch(() => {});
    }
    const timer = setInterval(() => {
      dispatch(rollLifeDay());
      openAlarmIfRinging();
    }, 15000);
    return () => clearInterval(timer);
  }, [alarmArmed, alarmRepeat, alarmTime, dispatch, status]);

  return null;
}

function MainTabs() {
  const themeMode = useSelector((state) => state.daySheet.themeMode);
  const colors = getColors(themeMode);
  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
      tabBarActiveTintColor: colors.gold,
      tabBarInactiveTintColor: colors.muted,
    }),
    [colors]
  );

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen
        name="Sheet"
        component={DaySheetScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="checkbox-outline" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={DaySettingsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

function ThemedApp() {
  const themeMode = useSelector((state) => state.daySheet.themeMode);
  const colors = getColors(themeMode);
  const navTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: themeMode !== "light",
      colors: {
        ...DefaultTheme.colors,
        background: colors.bg,
        card: colors.bg,
        text: colors.text,
        border: colors.line,
        primary: colors.gold,
      },
    }),
    [colors, themeMode]
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={themeMode === "light" ? "dark" : "light"} />
      <SheetSync />
      <NavigationContainer ref={navigationRef} theme={navTheme} linking={linking} onReady={openAlarmIfRinging}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Main" component={MainTabs} />
          <Stack.Screen name="DayAlarm" component={DayAlarmScreen} options={{ gestureEnabled: false }} />
        </Stack.Navigator>
      </NavigationContainer>
    </View>
  );
}

export default function App() {
  return (
    <Provider store={sheetStore}>
      <ThemedApp />
    </Provider>
  );
}
