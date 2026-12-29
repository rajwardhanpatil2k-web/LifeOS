import { configureStore } from "@reduxjs/toolkit";
import daySheetReducer from "./daySheetSlice";

export const sheetStore = configureStore({
  reducer: {
    daySheet: daySheetReducer,
  },
});
