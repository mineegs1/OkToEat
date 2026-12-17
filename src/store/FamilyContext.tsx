import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from 'react';
  
  import { GDPR_POLICY_VERSION } from '@/data/allergensCatalog';
import {
    deleteAllUserData,
    deleteProfile,
    getAllProfiles,
    getGdprConsent,
    initDatabase,
    saveGdprConsent,
    upsertProfile,
} from '@/db/database';
import {
    type FamilyProfile,
    type GdprConsent,
    type ProfileAllergen,
} from '@/types/profile';
  
  export interface SaveProfileInput {
    id?: string;
    name: string;
    avatarColor: string;
    avatarUri?: string | null;
    allergens: ProfileAllergen[];
  }
  
  interface FamilyContextValue {
    isLoading: boolean;
    gdprConsent: GdprConsent;
    profiles: FamilyProfile[];
    acceptGdpr: () => Promise<void>;
    saveProfile: (input: SaveProfileInput) => Promise<FamilyProfile>;
    removeProfile: (profileId: string) => Promise<void>;
    wipeAllData: () => Promise<void>;
  }
  
  const FamilyContext = createContext<FamilyContextValue | undefined>(undefined);
  
  export function createLocalId(prefix: string): string {
    const randomPart = Math.random().toString(36).slice(2, 8);
    return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
  }
  
  export function FamilyProvider({ children }: { children: React.ReactNode }) {
    const [isLoading, setIsLoading] = useState(true);
    const [gdprConsent, setGdprConsent] = useState<GdprConsent>({
      accepted: false,
      acceptedAt: null,
      policyVersion: GDPR_POLICY_VERSION,
    });
    const [profiles, setProfiles] = useState<FamilyProfile[]>([]);
  
    const loadFromDb = useCallback(async () => {
      try {
        await initDatabase();
        const [consent, savedProfiles] = await Promise.all([
          getGdprConsent(),
          getAllProfiles(),
        ]);
        setGdprConsent(consent);
        setProfiles(savedProfiles);
      } finally {
        setIsLoading(false);
      }
    }, []);
  
    useEffect(() => {
      loadFromDb();
    }, [loadFromDb]);
  
    const acceptGdpr = useCallback(async () => {
      const updated = await saveGdprConsent(GDPR_POLICY_VERSION);
      setGdprConsent(updated);
    }, []);
  
    const saveProfile = useCallback(
      async (input: SaveProfileInput): Promise<FamilyProfile> => {
        const now = new Date().toISOString();
        const existing = input.id
          ? profiles.find((p) => p.id === input.id)
          : undefined;
  
        const nextProfile: FamilyProfile = {
          id: existing?.id ?? createLocalId('prof'),
          name: input.name.trim(),
          avatarColor: input.avatarColor,
          avatarUri:
            input.avatarUri !== undefined
              ? input.avatarUri
              : (existing?.avatarUri ?? null),
          allergens: input.allergens,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };
  
        await upsertProfile(nextProfile);
        setProfiles((prev) => {
          const exists = prev.some((p) => p.id === nextProfile.id);
          return exists
            ? prev.map((p) => (p.id === nextProfile.id ? nextProfile : p))
            : [...prev, nextProfile];
        });
  
        return nextProfile;
      },
      [profiles]
    );
  
    const removeProfile = useCallback(async (profileId: string) => {
      await deleteProfile(profileId);
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
    }, []);
  
    const wipeAllData = useCallback(async () => {
      await deleteAllUserData();
      setProfiles([]);
      setGdprConsent({
        accepted: false,
        acceptedAt: null,
        policyVersion: GDPR_POLICY_VERSION,
      });
    }, []);
  
    const value = useMemo<FamilyContextValue>(
      () => ({
        isLoading,
        gdprConsent,
        profiles,
        acceptGdpr,
        saveProfile,
        removeProfile,
        wipeAllData,
      }),
      [
        isLoading,
        gdprConsent,
        profiles,
        acceptGdpr,
        saveProfile,
        removeProfile,
        wipeAllData,
      ]
    );
  
    return (
      <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>
    );
  }
  
  export function useFamily(): FamilyContextValue {
    const ctx = useContext(FamilyContext);
    if (!ctx) {
      throw new Error('useFamily deve essere usato dentro FamilyProvider');
    }
    return ctx;
  }
  