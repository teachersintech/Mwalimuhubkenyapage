import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth } from '../lib/firebase.ts';
import {
  fetchProfileAndRoles,
  isCmsOwnerEmail,
  isExclusiveCmsOwner,
  OWNER_CMS_EMAIL,
  signOutAllDevicesSupabase,
  signOutSupabase,
  syncFirebaseUserDocuments,
  toAppUser,
  type AppRole,
  type AppSession,
  type AppUser,
  type MemberProfile,
} from '../lib/supabase/auth.ts';

export const INITIAL_OWNER_EMAIL = OWNER_CMS_EMAIL;

interface AuthContextValue {
  configured: boolean;
  loading: boolean;
  session: AppSession | null;
  user: AppUser | null;
  profile: MemberProfile | null;
  roles: AppRole[];
  isCmsOwner: boolean;
  schemaReady: boolean;
  schemaMessage: string;
  ownerBootstrapError: string | null;
  isPasswordRecovery: boolean;
  sessionExpiredNotice: string | null;
  clearPasswordRecovery: () => void;
  clearSessionExpiredNotice: () => void;
  refreshProfile: () => Promise<void>;
  refreshAuthAndSchema: () => Promise<void>;
  signOut: () => Promise<void>;
  signOutAllDevices: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function detectRecoveryFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  return mode === 'reset-password' || mode === 'resetPassword';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = true;
  const schemaReady = true;
  const schemaMessage = '';

  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<AppSession | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [ownerBootstrapError, setOwnerBootstrapError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(detectRecoveryFromUrl);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<string | null>(null);

  const syncSeqRef = useRef(0);
  const hadSessionRef = useRef(false);
  const intentionalSignOutRef = useRef(false);

  const syncFirebaseUser = async (fbUser: FirebaseUser | null, isManualRefresh = false) => {
    const seq = ++syncSeqRef.current;

    if (!fbUser) {
      if (hadSessionRef.current && !intentionalSignOutRef.current) {
        setSessionExpiredNotice('Your session expired or was signed out. Please sign in again.');
      }
      hadSessionRef.current = false;
      intentionalSignOutRef.current = false;
      setSession(null);
      setUser(null);
      setProfile(null);
      setRoles([]);
      setOwnerBootstrapError(null);
      setLoading(false);
      return;
    }

    if (isManualRefresh) {
      setLoading(true);
    }

    hadSessionRef.current = true;
    intentionalSignOutRef.current = false;
    setSessionExpiredNotice(null);

    const appUser = toAppUser(fbUser);
    const token = await fbUser.getIdToken().catch(() => 'firebase-session');
    if (syncSeqRef.current !== seq) return;

    setUser(appUser);
    setSession({ access_token: token, user: appUser });

    if (fbUser.emailVerified) {
      try {
        await syncFirebaseUserDocuments(fbUser);
        if (syncSeqRef.current !== seq) return;
        setOwnerBootstrapError(null);
      } catch (err) {
        if (syncSeqRef.current !== seq) return;
        if (isCmsOwnerEmail(fbUser.email)) {
          setOwnerBootstrapError(err instanceof Error ? err.message : 'Unable to sync owner profile.');
        } else {
          setOwnerBootstrapError(null);
        }
      }
    } else if (isCmsOwnerEmail(fbUser.email)) {
      setOwnerBootstrapError('Your owner email address is not verified yet. Please verify your email or use Continue with Google.');
    } else {
      setOwnerBootstrapError(null);
    }

    const res = await fetchProfileAndRoles(fbUser.uid, appUser);
    if (syncSeqRef.current !== seq) return;
    setProfile(res.profile);
    setRoles(res.roles);
    setLoading(false);
  };

  useEffect(() => {
    let mounted = true;
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!mounted) return;
      void syncFirebaseUser(fbUser, false);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    const currentFb = auth.currentUser;
    if (!currentFb) {
      setProfile(null);
      setRoles([]);
      return;
    }
    const appUser = toAppUser(currentFb);
    setUser(appUser);
    const res = await fetchProfileAndRoles(currentFb.uid, appUser);
    setProfile(res.profile);
    setRoles(res.roles);
  };

  const refreshAuthAndSchema = async () => {
    const currentFb = auth.currentUser;
    if (currentFb) {
      await currentFb.reload().catch(() => {});
      await currentFb.getIdToken(true).catch(() => {});
    }
    await syncFirebaseUser(auth.currentUser, true);
  };

  const handleSignOut = async () => {
    intentionalSignOutRef.current = true;
    await signOutSupabase();
    hadSessionRef.current = false;
    setSession(null);
    setUser(null);
    setProfile(null);
    setRoles([]);
    setOwnerBootstrapError(null);
    setIsPasswordRecovery(false);
    setSessionExpiredNotice(null);
  };

  const handleSignOutAllDevices = async () => {
    intentionalSignOutRef.current = true;
    await signOutAllDevicesSupabase();
    hadSessionRef.current = false;
    setSession(null);
    setUser(null);
    setProfile(null);
    setRoles([]);
    setOwnerBootstrapError(null);
    setIsPasswordRecovery(false);
    setSessionExpiredNotice(null);
  };

  const isCmsOwner = isExclusiveCmsOwner(user?.email, roles);

  return (
    <AuthContext.Provider
      value={{
        configured,
        loading,
        session,
        user,
        profile,
        roles,
        isCmsOwner,
        schemaReady,
        schemaMessage,
        ownerBootstrapError,
        isPasswordRecovery,
        sessionExpiredNotice,
        clearPasswordRecovery: () => setIsPasswordRecovery(false),
        clearSessionExpiredNotice: () => setSessionExpiredNotice(null),
        refreshProfile,
        refreshAuthAndSchema,
        signOut: handleSignOut,
        signOutAllDevices: handleSignOutAllDevices,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return ctx;
}
