import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { WEEKDAYS, currentWeekday, nextAlarmAt, parseClock } from "./daySheet";

const STORAGE_KEY = "lifeos.daySheet.v2";

function blankTask(title) {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: String(title || "").trim(),
    done: false,
  };
}

function emptyWeek() {
  return { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
}

function tasksFor(state, day) {
  const key = String(day);
  if (!Array.isArray(state.byDay[key])) state.byDay[key] = [];
  return state.byDay[key];
}

function normalizeWeek(raw) {
  const week = emptyWeek();
  for (const day of WEEKDAYS) {
    const rows = raw?.[day] || raw?.[String(day)];
    if (!Array.isArray(rows)) continue;
    week[day] = rows
      .filter((row) => row && String(row.title || "").trim())
      .map((row) => ({
        id: String(row.id || blankTask(row.title).id),
        title: String(row.title).trim(),
        done: !!row.done,
      }));
  }
  return week;
}

function normalizeClock(value) {
  const { hour, minute } = parseClock(value);
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

async function readStored() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_e) {
    return null;
  }
}

export const hydrateDaySheet = createAsyncThunk("daySheet/hydrate", async () => readStored());

function snapshotOf(state) {
  return {
    themeMode: state.themeMode,
    dayChangeTime: state.dayChangeTime,
    alarmTime: state.alarmTime,
    alarmRepeat: state.alarmRepeat,
    alarmArmed: state.alarmArmed,
    nextFireAt: state.nextFireAt,
    byDay: state.byDay,
  };
}

export const persistDaySheet = createAsyncThunk("daySheet/persist", async (snapshot) => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  return true;
});

export const saveDaySheetNow = createAsyncThunk("daySheet/saveNow", async (_, { getState }) => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(snapshotOf(getState().daySheet)));
  return Date.now();
});

function freshDay(dayChangeTime) {
  return currentWeekday(new Date(), dayChangeTime);
}

const daySheetSlice = createSlice({
  name: "daySheet",
  initialState: {
    status: "idle",
    themeMode: "dark",
    dayChangeTime: "01:00",
    alarmTime: "01:00",
    alarmRepeat: "everyday",
    alarmArmed: true,
    nextFireAt: nextAlarmAt(new Date(), "01:00"),
    lifeDay: freshDay("01:00"),
    selectedDay: freshDay("01:00"),
    byDay: emptyWeek(),
  },
  reducers: {
    selectDay(state, action) {
      const day = Number(action.payload);
      if (day >= 0 && day <= 6) state.selectedDay = day;
    },
    rollLifeDay(state) {
      const next = currentWeekday(new Date(), state.dayChangeTime || "01:00");
      if (state.lifeDay !== next) {
        state.lifeDay = next;
        state.selectedDay = next;
      }
      if (state.alarmRepeat === "next" && state.alarmArmed && state.nextFireAt > 0 && Date.now() >= state.nextFireAt) {
        state.alarmArmed = false;
        state.nextFireAt = 0;
      }
    },
    setThemeMode(state, action) {
      state.themeMode = action.payload === "light" ? "light" : "dark";
    },
    setDayChangeTime(state, action) {
      state.dayChangeTime = normalizeClock(action.payload);
      state.lifeDay = currentWeekday(new Date(), state.dayChangeTime);
      state.selectedDay = state.lifeDay;
    },
    setAlarmTime(state, action) {
      state.alarmTime = normalizeClock(action.payload);
      if (state.alarmArmed) state.nextFireAt = nextAlarmAt(new Date(), state.alarmTime);
    },
    setAlarmRepeat(state, action) {
      state.alarmRepeat = action.payload === "next" ? "next" : "everyday";
      state.alarmArmed = true;
      state.nextFireAt = nextAlarmAt(new Date(), state.alarmTime);
    },
    addTask(state, action) {
      const title = String(action.payload?.title || "").trim();
      const day = Number(action.payload?.day);
      if (!title || day < 0 || day > 6) return;
      tasksFor(state, day).push(blankTask(title));
    },
    editTask(state, action) {
      const title = String(action.payload?.title || "").trim();
      const row = tasksFor(state, action.payload?.day).find((item) => item.id === action.payload?.id);
      if (!row || !title) return;
      row.title = title;
    },
    deleteTask(state, action) {
      const day = String(action.payload?.day);
      state.byDay[day] = tasksFor(state, day).filter((item) => item.id !== action.payload?.id);
    },
    toggleTask(state, action) {
      const row = tasksFor(state, action.payload?.day).find((item) => item.id === action.payload?.id);
      if (!row) return;
      row.done = !row.done;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(hydrateDaySheet.fulfilled, (state, action) => {
      const saved = action.payload || {};
      state.status = "ready";
      state.themeMode = saved.themeMode === "light" ? "light" : "dark";
      state.dayChangeTime = normalizeClock(saved.dayChangeTime || "01:00");
      state.alarmTime = normalizeClock(saved.alarmTime || "01:00");
      state.alarmRepeat = saved.alarmRepeat === "next" ? "next" : "everyday";
      state.byDay = normalizeWeek(saved.byDay);
      state.lifeDay = currentWeekday(new Date(), state.dayChangeTime);
      state.selectedDay = state.lifeDay;
      const fireAt = Number(saved.nextFireAt) || 0;
      const missedOneShot = state.alarmRepeat === "next" && fireAt > 0 && Date.now() >= fireAt;
      state.alarmArmed = saved.alarmArmed === false || missedOneShot ? false : saved.alarmArmed !== false;
      if (saved.alarmArmed == null && state.alarmRepeat === "everyday") state.alarmArmed = true;
      state.nextFireAt = state.alarmArmed ? nextAlarmAt(new Date(), state.alarmTime) : 0;
    });
  },
});

export const {
  selectDay,
  rollLifeDay,
  setThemeMode,
  setDayChangeTime,
  setAlarmTime,
  setAlarmRepeat,
  addTask,
  editTask,
  deleteTask,
  toggleTask,
} = daySheetSlice.actions;
export const rollLifeDate = rollLifeDay;
export default daySheetSlice.reducer;
