import { useQuery } from "@tanstack/react-query";

import { api } from "@/api/axiosinstance";
import { useAction } from "@/hooks/useAction";
import { useAuth } from "@/stores/auth";
import { mergeServerItems, type ServerInboxItem, useInbox } from "@/stores/inbox";

type InboxPage = { items: ServerInboxItem[]; nextCursor: string | null };

export const inboxKeys = { first: ["inbox", "first"] as const };

// load the newest page of the inbox
async function fetchFirstPage() {
  const page = await api.get<InboxPage>("/me/inbox");
  mergeServerItems(page.items);
  if (useInbox.getState().nextCursor === null || page.items.length === 0) {
    useInbox.setState({ nextCursor: page.nextCursor });
  }
  return page.items.length;
}

// the inbox, refreshed from the api
export function useInboxFeed() {
  const signedIn = useAuth((s) => !!s.user);
  const query = useQuery({ queryKey: inboxKeys.first, queryFn: fetchFirstPage, enabled: signedIn });
  const nextCursor = useInbox((s) => s.nextCursor);
  return { refetch: query.refetch, isRefetching: query.isRefetching, hasOlder: !!nextCursor };
}

// load the next page of older items
export function useOlderInbox() {
  return useAction(async (_: void) => {
    const cursor = useInbox.getState().nextCursor;
    if (!cursor) return;
    const page = await api.get<InboxPage>("/me/inbox", { cursor });
    mergeServerItems(page.items);
    useInbox.setState({ nextCursor: page.nextCursor });
  });
}
