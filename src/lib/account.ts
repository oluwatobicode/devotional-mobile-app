import { cancelAllNotifications } from "@/lib/notifications";
import { useAuth } from "@/stores/auth";
import { clearLocalData } from "@/stores/settings";

/**
 * Signs out and wipes what this phone saved after the account was deleted.
 * Signing out makes the app jump to the Welcome screen by itself (see `Stack.Protected`
 * in the root layout). The root layout also calls this on start-up if the app was closed
 * on the "Account deleted" screen before "Done" was tapped.
 */
export function finishAccountDeletion() {
  useAuth.getState().signOut();
  clearLocalData();
  void cancelAllNotifications();
}
