import { useNetworkState } from "expo-network";

// true when the phone has internet
export function useIsOnline() {
  const { isConnected, isInternetReachable } = useNetworkState();
  return isConnected !== false && isInternetReachable !== false;
}
