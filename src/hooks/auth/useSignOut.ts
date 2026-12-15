import { useMutation } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { endLocalSession } from "@/api/queryClient";
import { pushBeforeSignOut } from "@/api/sync";

// sign out on the server
export function useSignOut() {
  return useMutation({
    mutationFn: async () => {
      await pushBeforeSignOut();
      return api.post("/auth/sign-out");
    },
    onSettled: () => endLocalSession(),
  });
}
