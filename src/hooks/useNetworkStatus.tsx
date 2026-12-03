import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { setApiNetworkOnline } from '../services/apiClient';

export interface NetworkStatus {
  isOnline: boolean;
  ready: boolean;
}

function initialOnlineState(): boolean {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean') {
    return navigator.onLine;
  }
  return true;
}

// Sync initial web connectivity before any child effects fire.
setApiNetworkOnline(initialOnlineState());

const NetworkContext = createContext<NetworkStatus>({
  isOnline: initialOnlineState(),
  ready: Platform.OS === 'web',
});

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(initialOnlineState);
  const [ready, setReady] = useState<boolean>(Platform.OS === 'web');

  useEffect(() => {
    const update = (online: boolean) => {
      setApiNetworkOnline(online);
      setIsOnline(online);
      setReady(true);
    };

    void NetInfo.fetch().then((state) => {
      const online = state.isConnected !== false && state.isInternetReachable !== false;
      update(online);
    });

    const unsubNetInfo = NetInfo.addEventListener((state) => {
      const online = state.isConnected !== false && state.isInternetReachable !== false;
      update(online);
    });

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const onOnline = () => update(true);
      const onOffline = () => update(false);
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
        unsubNetInfo();
        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
      };
    }

    return () => unsubNetInfo();
  }, []);

  return <NetworkContext.Provider value={{ isOnline, ready }}>{children}</NetworkContext.Provider>;
}

export function useNetworkStatus(): NetworkStatus {
  return useContext(NetworkContext);
}
