import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { lifeDate } from "./daySheet";

const STORAGE_KEY = "lifeos.daySheet.v1";

function blankTask(title) {
  return {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: String(title || "").trim(),
    done: false,
  };
}

function tasksFor(state, date) {
  if (!state.byDate[date]) state.byDate[date] = [];
  return state.byDate[date];
}

async function readStored() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_e) {
    return {};
  }
}

export const hydrateDaySheet = createAsyncThunk("daySheet/hydrate", async () => readStored());

export const persistDaySheet = createAsyncThunk("daySheet/persist", async (byDate) => {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(byDate));
  return true;
});

const daySheetSlice = createSlice({
  name: "daySheet",
  initialState: {
    status: "idle",
    lifeDate: lifeDate(),
    selectedDate: lifeDate(),
    byDate: {},
  },
  reducers: {
    selectDate(state, action) {
      if (typeof action.payload === "string" && action.payload) state.selectedDate = action.payload;
    },
    rollLifeDate(state) {
      const next = lifeDate();
      if (state.lifeDate === next) return;
      state.lifeDate = next;
      state.selectedDate = next;
    },
    addTask(state, action) {
      const date = action.payload?.date;
      const title = String(action.payload?.title || "").trim();
      if (!date || !title) return;
      tasksFor(state, date).push(blankTask(title));
    },
    editTask(state, action) {
      const date = action.payload?.date;
      const title = String(action.payload?.title || "").trim();
      const row = tasksFor(state, date).find((item) => item.id === action.payload?.id);
      if (!row || !title) return;
      row.title = title;
    },
    deleteTask(state, action) {
      const date = action.payload?.date;
      state.byDate[date] = tasksFor(state, date).filter((item) => item.id !== action.payload?.id);
    },
    toggleTask(state, action) {
      const row = tasksFor(state, action.payload?.date).find((item) => item.id === action.payload?.id);
      if (!row) return;
      row.done = !row.done;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(hydrateDaySheet.fulfilled, (state, action) => {
      state.status = "ready";
      state.byDate = action.payload || {};
      state.lifeDate = lifeDate();
      state.selectedDate = state.lifeDate;
    });
  },
});

export const { selectDate, rollLifeDate, addTask, editTask, deleteTask, toggleTask } = daySheetSlice.actions;
export default daySheetSlice.reducer;
