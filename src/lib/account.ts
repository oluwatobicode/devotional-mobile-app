import { forgetSession } from "@/api/queryClient";
import { forgetSyncData } from "@/api/sync";
import { clearTokens } from "@/api/tokens";
import { cancelAllNotifications } from "@/lib/notifications";
import { useAuth } from "@/stores/auth";
import { clearLocalData } from "@/stores/settings";

// sign out and wipe local data after deletion
export function finishAccountDeletion() {
  useAuth.getState().signOut();
  void clearTokens();
  forgetSession();
  clearLocalData();
  forgetSyncData();
  void cancelAllNotifications();
}
