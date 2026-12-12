import AsyncStorage from "@react-native-async-storage/async-storage";
import { createJSONStorage } from "zustand/middleware";

/** Where persisted stores save their data on the phone. */
export const storage = createJSONStorage(() => AsyncStorage);
