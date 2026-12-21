import * as Updates from 'expo-updates';
import { useEffect, useRef } from 'react';
import { Alert, AppState, Platform } from 'react-native';

export function useAutoUpdate(language: 'it' | 'en' = 'it'): void {
  const checkingRef = useRef(false);
  const promptedRef = useRef(false);

  useEffect(() => {
    if (Platform.OS === 'web' || __DEV__ || !Updates.isEnabled) {
      return;
    }

    const checkAndFetchUpdate = async () => {
      if (checkingRef.current || promptedRef.current) return;
      checkingRef.current = true;

      try {
        const result = await Updates.checkForUpdateAsync();
        if (!result.isAvailable) return;

        await Updates.fetchUpdateAsync();
        promptedRef.current = true;

        Alert.alert(
          language === 'it'
            ? 'Aggiornamento disponibile'
            : 'Update available',
          language === 'it'
            ? 'È pronta una nuova versione di OkToEat. Riavvia ora per applicarla subito.'
            : 'A new version of OkToEat is ready. Restart now to apply it.',
          [
            {
              text: language === 'it' ? 'Più tardi' : 'Later',
              style: 'cancel',
            },
            {
              text: language === 'it' ? 'Aggiorna ora' : 'Update now',
              onPress: () => {
                Updates.reloadAsync().catch(() => {});
              },
            },
          ]
        );
      } catch {
        // Ignora silenziosamente se offline o server non raggiungibile
      } finally {
        checkingRef.current = false;
      }
    };

    void checkAndFetchUpdate();

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkAndFetchUpdate();
      }
    });

    return () => {
      sub.remove();
    };
  }, [language]);
}
