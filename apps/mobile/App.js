import { useEffect } from "react";
import { View } from "react-native";
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Provider, useDispatch } from "react-redux";
import * as Linking from "expo-linking";
import { StatusBar } from "expo-status-bar";
import { sheetStore } from "./src/sheetStore";
import DaySheetScreen from "./src/screens/DaySheetScreen";
import DayAlarmScreen from "./src/screens/DayAlarmScreen";
import { rollLifeDate } from "./src/daySheetSlice";
import { DARK_COLORS as colors } from "./src/theme";
import { WAKE_DEEP_LINK_PATH } from "./src/wakeAlarmConfig";
import { isWakeAlarmRinging, scheduleDailyWakeAlarm, wasWakeAlarmJustDismissed } from "./src/wakeAlarm";

const Stack = createNativeStackNavigator();
export const navigationRef = createNavigationContainerRef();

const linking = {
  prefixes: [Linking.createURL("/"), "lifeos://"],
  config: {
    screens: {
      DaySheet: "",
      DayAlarm: WAKE_DEEP_LINK_PATH,
    },
  },
};

const navTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.bg,
    text: colors.text,
    border: colors.line,
    primary: colors.gold,
  },
};

function openAlarmIfRinging() {
  if (!navigationRef.isReady() || wasWakeAlarmJustDismissed()) return;
  isWakeAlarmRinging()
    .then((ringing) => {
      if (!ringing) return;
      const route = navigationRef.getCurrentRoute()?.name;
      if (route !== "DayAlarm") navigationRef.navigate("DayAlarm");
    })
    .catch(() => {});
}

function AlarmWatch() {
  const dispatch = useDispatch();
  useEffect(() => {
    scheduleDailyWakeAlarm("01:00").catch(() => {});
    const timer = setInterval(() => {
      dispatch(rollLifeDate());
      openAlarmIfRinging();
    }, 15000);
    return () => clearInterval(timer);
  }, [dispatch]);
  return null;
}

export default function App() {
  return (
    <Provider store={sheetStore}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <StatusBar style="light" />
        <AlarmWatch />
        <NavigationContainer ref={navigationRef} theme={navTheme} linking={linking} onReady={openAlarmIfRinging}>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="DaySheet" component={DaySheetScreen} />
            <Stack.Screen name="DayAlarm" component={DayAlarmScreen} options={{ gestureEnabled: false }} />
          </Stack.Navigator>
        </NavigationContainer>
      </View>
    </Provider>
  );
}
