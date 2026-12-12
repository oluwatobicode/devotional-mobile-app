import { useNetworkState } from "expo-network";

/**
 * True when the phone has internet. `useNetworkState` (expo-network) listens for changes
 * and re-renders us when Wi-Fi or mobile data comes and goes.
 *
 * Right after launch the state is still unknown (`undefined`), so we count that as online:
 * better than flashing the offline banner for a split second on every start.
 */
export function useIsOnline() {
  const { isConnected, isInternetReachable } = useNetworkState();
  return isConnected !== false && isInternetReachable !== false;
}
