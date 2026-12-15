import { useMutation } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { removePushToken } from "@/api/push";
import { endLocalSession } from "@/api/queryClient";
import { pushBeforeSignOut } from "@/api/sync";

// sign out on the server
export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      await pushBeforeSignOut();
      await removePushToken();
      return api.post("/auth/sign-out");
    },
    onSettled: () => endLocalSession(),
  });
}
