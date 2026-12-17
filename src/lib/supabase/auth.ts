import {
  browserLocalPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleAuthProvider } from '../firebase.ts';
import { handleFirestoreError, OperationType } from '../firestore-errors.ts';
import type { Locale } from '../../types/database.ts';

export type AppRole = 'member' | 'admin';

export interface AppUser {
  id: string;
  email: string | null;
  email_confirmed_at: string | null;
  user_metadata: {
    full_name?: string;
    phone?: string;
    preferred_language?: Locale;
    avatar_url?: string;
  };
}

export interface AppSession {
  access_token: string;
  user: AppUser;
}

export interface MemberProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  preferredLanguage: Locale;
  newsletterSubscribed: boolean;
}

export interface SupabaseAuthContextState {
  configured: boolean;
  session: AppSession | null;
  user: AppUser | null;
  profile: MemberProfile | null;
  roles: AppRole[];
}

export const OWNER_CMS_EMAIL = 'hartglobalfoundation@gmail.com';

void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore persistence warning in restricted browser contexts
});

export function toAppUser(fbUser: FirebaseUser): AppUser {
  return {
    id: fbUser.uid,
    email: fbUser.email,
    email_confirmed_at: fbUser.emailVerified ? new Date().toISOString() : null,
    user_metadata: {
      full_name: fbUser.displayName ?? undefined,
      avatar_url: fbUser.photoURL ?? undefined,
    },
  };
}

export function sanitizeInternalRedirect(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, 'https://mwalimuhub.invalid');
    if (parsed.origin !== 'https://mwalimuhub.invalid') {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function isStaffRole(roles: AppRole[]): boolean {
  return roles.includes('admin');
}

export function isEventOperatorRole(roles: AppRole[]): boolean {
  return roles.includes('admin');
}

export function isAdminRole(roles: AppRole[]): boolean {
  return roles.includes('admin');
}

export function isCmsOwnerEmail(email: string | null | undefined): boolean {
  return Boolean(email && email.trim().toLowerCase() === OWNER_CMS_EMAIL);
}

export function isExclusiveCmsOwner(
  email: string | null | undefined,
  roles: AppRole[],
): boolean {
  return isCmsOwnerEmail(email) && roles.includes('admin');
}

export function detectEmailConfirmationResult(
  search: string,
  hash: string,
): {
  confirmed: boolean;
  errorMessage: string | null;
} {
  const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashClean.startsWith('?') ? hashClean.slice(1) : hashClean);

  const errorDesc =
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error');

  if (errorDesc) {
    return {
      confirmed: false,
      errorMessage: errorDesc.replace(/\+/g, ' '),
    };
  }

  const mode = searchParams.get('mode') || hashParams.get('mode');
  if (mode === 'reset-password' || mode === 'resetPassword') {
    return { confirmed: false, errorMessage: null };
  }

  const verifiedFlag = searchParams.get('verified') === '1' || mode === 'verifyEmail';
  if (verifiedFlag) {
    return { confirmed: true, errorMessage: null };
  }

  return { confirmed: false, errorMessage: null };
}

export function resolvePostLoginDestination(options: {
  roles: AppRole[];
  email?: string | null;
  rawRedirect: string | null | undefined;
  locale: Locale;
}): string {
  const memberDashboard = `/${options.locale}/dashboard`;
  const accountPath = `/${options.locale}/account`;
  const owner = isExclusiveCmsOwner(options.email, options.roles) || isCmsOwnerEmail(options.email);

  const sanitized = options.rawRedirect
    ? sanitizeInternalRedirect(options.rawRedirect, memberDashboard)
    : null;

  const cleanTarget =
    sanitized && !sanitized.startsWith(accountPath) && sanitized !== '/account' ? sanitized : null;

  if (owner) {
    if (
      cleanTarget &&
      !cleanTarget.startsWith('/admin') &&
      cleanTarget !== memberDashboard &&
      !cleanTarget.startsWith(`${memberDashboard}/`)
    ) {
      return cleanTarget;
    }
    return '/admin';
  }

  if (cleanTarget && cleanTarget.startsWith('/admin')) {
    return memberDashboard;
  }

  return cleanTarget ?? memberDashboard;
}

export function isValidKenyanOrIntlPhone(raw: string): boolean {
  const cleaned = raw.trim();
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15 && /^[+\d\s()-]{9,24}$/.test(cleaned);
}

export function isValidEmailAddress(raw: string): boolean {
  const cleaned = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned) && cleaned.length <= 254;
}

export function formatAuthErrorMessage(rawMessage: string, locale: Locale = 'en'): string {
  const isSw = locale === 'sw';
  const msg = rawMessage.trim();

  if (/auth\/operation-not-allowed/i.test(msg)) {
    return isSw
      ? 'Kuingia kwa barua pepe na nenosiri hakujawashwa kwenye Firebase Console. Tafadhali tumia kitufe cha "Endelea na Google" au washa Email/Password katika Firebase Authentication.'
      : 'Email & Password sign-in is not yet enabled in Firebase Console. Please use "Continue with Google" above or enable Email/Password under Firebase Authentication -> Sign-in method.';
  }
  if (/email not confirmed|email not verified/i.test(msg)) {
    return isSw
      ? 'Barua pepe yako bado haijathibitishwa. Tafadhali kagua kikasha chako au tuma tena kiungo cha uthibitisho.'
      : 'Your email address is not verified yet. Check your inbox or resend the verification email below.';
  }
  if (/auth\/invalid-credential|auth\/wrong-password|auth\/user-not-found|invalid login credentials/i.test(msg)) {
    return isSw
      ? 'Barua pepe au nenosiri si sahihi. Jaribu tena, tumia "Endelea na Google", au weka upya nenosiri.'
      : 'Invalid email or password. Try again, sign in with Google, or use Forgot password.';
  }
  if (/auth\/email-already-in-use|already exists|user already registered/i.test(msg)) {
    return isSw
      ? 'Barua pepe hii tayari ina akaunti. Tafadhali ingia kwa nenosiri lako, tumia Google, au weka upya nenosiri.'
      : 'An account with this email already exists. Please sign in with your password, Google, or reset your password.';
  }
  if (/auth\/too-many-requests|rate limit|too many requests/i.test(msg)) {
    return isSw
      ? 'Maombi mengi yametumwa kwa muda mfupi. Tafadhali subiri dakika chache kisha ujaribu tena.'
      : 'Too many authentication attempts. Please wait a moment and try again.';
  }
  if (/auth\/popup-closed-by-user/i.test(msg)) {
    return isSw
      ? 'Dirisha la kuingia na Google lilifungwa kabla ya kukamilika. Jaribu tena.'
      : 'Google sign-in window was closed before completing. Please try again.';
  }
  if (/auth\/popup-blocked/i.test(msg)) {
    return isSw
      ? 'Kivinjari kimezuia dirisha la Google. Ruhusu madirisha ibukizi au endelea na fomu ya barua pepe.'
      : 'Your browser blocked the Google pop-up window. Allow pop-ups or continue using your email address below.';
  }
  if (/auth\/unauthorized-domain/i.test(msg)) {
    return isSw
      ? 'Kuingia na Google hakukuweza kufanya kazi kwa kikoa hiki. Tafadhali ongeza kikoa kwenye Firebase Authorized Domains.'
      : 'Google sign-in is not yet authorised for this preview domain. Please ensure the domain is listed under Firebase Authentication Authorized Domains.';
  }
  if (/auth\/weak-password|password.*at least/i.test(msg)) {
    return isSw
      ? 'Nenosiri lazima liwe na angalau herufi 8.'
      : 'Password must be at least 8 characters long.';
  }
  return msg || (isSw ? 'Imeshindwa kukamilisha uthibitishaji.' : 'Unable to complete authentication.');
}

export async function syncFirebaseUserDocuments(
  fbUser: FirebaseUser,
  hints?: {
    fullName?: string;
    phone?: string;
    preferredLanguage?: Locale;
    newsletterSubscribed?: boolean;
  },
): Promise<void> {
  if (!fbUser.emailVerified || !fbUser.email) {
    return;
  }

  const uid = fbUser.uid;
  const email = fbUser.email.trim().toLowerCase();
  const isOwnerAdmin = isCmsOwnerEmail(email) && fbUser.emailVerified;
  const desiredRole: AppRole = isOwnerAdmin ? 'admin' : 'member';

  const rawName = (hints?.fullName ?? fbUser.displayName ?? email.split('@')[0] ?? 'Member').trim();
  const safeName = (rawName.length >= 2 ? rawName : `${rawName} Member`).slice(0, 140);
  const safePhone = (hints?.phone ?? '').trim().slice(0, 32);
  const safeLang: Locale = hints?.preferredLanguage === 'sw' ? 'sw' : 'en';

  const userRef = doc(db, 'users', uid);
  let userExists = false;
  let existingRole: AppRole | null = null;
  let existingLang: Locale = safeLang;
  let existingNewsletter = Boolean(hints?.newsletterSubscribed);

  try {
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      userExists = true;
      const d = userSnap.data() as Record<string, unknown>;
      existingRole = d.role === 'admin' ? 'admin' : 'member';
      existingLang = d.preferredLanguage === 'sw' ? 'sw' : 'en';
      existingNewsletter = Boolean(d.newsletterSubscribed);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  try {
    if (!userExists) {
      await setDoc(userRef, {
        uid,
        displayName: safeName.slice(0, 120),
        role: desiredRole,
        preferredLanguage: safeLang,
        newsletterSubscribed: Boolean(hints?.newsletterSubscribed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (isOwnerAdmin && existingRole !== 'admin') {
      await updateDoc(userRef, {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
    } else if (hints?.fullName || hints?.preferredLanguage !== undefined || hints?.newsletterSubscribed !== undefined) {
      await updateDoc(userRef, {
        displayName: safeName.slice(0, 120),
        preferredLanguage: hints.preferredLanguage ?? existingLang,
        newsletterSubscribed:
          hints.newsletterSubscribed !== undefined ? Boolean(hints.newsletterSubscribed) : existingNewsletter,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  const privateRef = doc(db, 'users', uid, 'private', 'info');
  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      const privPayload: Record<string, unknown> = {
        uid,
        fullName: safeName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (safePhone) {
        privPayload.phone = safePhone;
      }
      await setDoc(privateRef, privPayload);
    } else if (hints?.fullName || hints?.phone !== undefined) {
      const updates: Record<string, unknown> = {
        fullName: safeName,
        email,
        updatedAt: serverTimestamp(),
      };
      if (safePhone) {
        updates.phone = safePhone;
      }
      await updateDoc(privateRef, updates);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/private/info`);
  }

  if (isOwnerAdmin) {
    const adminRef = doc(db, 'admins', uid);
    try {
      const adminSnap = await getDoc(adminRef);
      if (!adminSnap.exists()) {
        await setDoc(adminRef, {
          uid,
          email,
          role: 'admin',
          createdAt: serverTimestamp(),
        });
      }
    } catch {
      // /admins record creation is strictly guarded by isAdmin()
    }
  }
}

export async function signInWithGoogle(preferredLanguage: Locale = 'en'): Promise<{
  user: AppUser;
  roles: AppRole[];
}> {
  googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, googleAuthProvider);
  await syncFirebaseUserDocuments(cred.user, { preferredLanguage });
  const appUser = toAppUser(cred.user);
  const roles: AppRole[] =
    isCmsOwnerEmail(cred.user.email) && cred.user.emailVerified ? ['admin'] : ['member'];
  return { user: appUser, roles };
}

export async function signInWithSupabasePassword(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  if (!isValidEmailAddress(cleanEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  if (!cred.user.emailVerified) {
    await sendEmailVerification(cred.user).catch(() => {});
    throw new Error(
      'Email not confirmed. We just checked your account — please click the verification link sent to your inbox first, or use Continue with Google.',
    );
  }
  await syncFirebaseUserDocuments(cred.user);
  const appUser = toAppUser(cred.user);
  const token = await cred.user.getIdToken();
  return {
    user: appUser,
    session: { access_token: token, user: appUser },
  };
}

export async function signUpWithSupabasePassword(input: {
  fullName?: string;
  email: string;
  phone?: string;
  password: string;
  preferredLanguage: Locale;
  redirectTarget?: 'account' | 'admin';
}) {
  const email = input.email.trim().toLowerCase();
  if (!isValidEmailAddress(email)) {
    throw new Error('Please enter a valid email address.');
  }

  const rawName = (input.fullName ?? '').trim();
  const fallbackName = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() || 'Member';
  const fullName = (rawName || fallbackName).slice(0, 140);
  if (rawName && rawName.length < 2) {
    throw new Error('Please enter your full name (at least 2 characters).');
  }

  const phone = (input.phone ?? '').trim().slice(0, 32);
  if (phone && !isValidKenyanOrIntlPhone(phone)) {
    throw new Error('Please enter a valid telephone number (e.g. +254 712 345 678).');
  }

  if (input.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, input.password);
    await updateProfile(cred.user, { displayName: fullName }).catch(() => {});

    const continueUrl =
      typeof window !== 'undefined' && window.location?.origin
        ? input.redirectTarget === 'admin'
          ? `${window.location.origin}/admin?verified=1`
          : `${window.location.origin}/${input.preferredLanguage}/account?verified=1`
        : undefined;

    await sendEmailVerification(
      cred.user,
      continueUrl ? { url: continueUrl, handleCodeInApp: false } : undefined,
    ).catch(() => {});

    if (cred.user.emailVerified) {
      await syncFirebaseUserDocuments(cred.user, {
        fullName,
        phone,
        preferredLanguage: input.preferredLanguage,
      });
    }

    const appUser = toAppUser(cred.user);
    return {
      user: appUser,
      session: cred.user.emailVerified
        ? { access_token: await cred.user.getIdToken(), user: appUser }
        : null,
      alreadyExists: false,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'auth/email-already-in-use') {
      return {
        user: null,
        session: null,
        alreadyExists: true,
      };
    }
    throw err;
  }
}

export async function resendSupabaseVerificationEmail(
  _email: string,
  preferredLanguage: Locale,
  redirectTarget: 'account' | 'admin' = 'account',
): Promise<void> {
  const current = auth.currentUser;
  if (!current) {
    throw new Error(
      'Please sign in with your email and password first so Firebase can resend your verification email, or use Continue with Google.',
    );
  }
  const continueUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? redirectTarget === 'admin'
        ? `${window.location.origin}/admin?verified=1`
        : `${window.location.origin}/${preferredLanguage}/account?verified=1`
      : undefined;
  await sendEmailVerification(
    current,
    continueUrl ? { url: continueUrl, handleCodeInApp: false } : undefined,
  );
}

export async function sendSupabasePasswordResetEmail(
  email: string,
  preferredLanguage: Locale,
  redirectTarget: 'account' | 'admin' = 'account',
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('Please enter the email address associated with your account.');
  }
  const continueUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? redirectTarget === 'admin'
        ? `${window.location.origin}/admin?mode=reset-password`
        : `${window.location.origin}/${preferredLanguage}/account?mode=reset-password`
      : undefined;

  await sendPasswordResetEmail(
    auth,
    cleanEmail,
    continueUrl ? { url: continueUrl, handleCodeInApp: false } : undefined,
  );
}

export async function updateSupabasePassword(newPassword: string): Promise<void> {
  if (newPassword.length < 8) {
    throw new Error('New password must be at least 8 characters long.');
  }
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const oobCode = params.get('oobCode');
    if (oobCode) {
      await confirmPasswordReset(auth, oobCode, newPassword);
      return;
    }
  }
  const current = auth.currentUser;
  if (!current) {
    throw new Error('Your session is not active. Please sign in or request a new reset link.');
  }
  await updatePassword(current, newPassword);
}

export async function signOutSupabase() {
  await signOut(auth);
}

export async function signOutAllDevicesSupabase() {
  await signOut(auth);
}

export async function fetchProfileAndRoles(
  userId: string,
  authUser?: AppUser | null,
): Promise<{
  profile: MemberProfile | null;
  roles: AppRole[];
}> {
  const currentFb = auth.currentUser;
  const email = (authUser?.email ?? currentFb?.email ?? '').trim().toLowerCase();
  const isVerified = Boolean(currentFb?.emailVerified ?? authUser?.email_confirmed_at);
  const ownerAdmin = isCmsOwnerEmail(email) && isVerified;
  const roles: AppRole[] = ownerAdmin ? ['admin'] : currentFb || authUser ? ['member'] : [];

  let fullName =
    authUser?.user_metadata?.full_name ||
    currentFb?.displayName ||
    (email ? email.split('@')[0] : 'Member');
  let phone = authUser?.user_metadata?.phone || '';
  let preferredLanguage: Locale = authUser?.user_metadata?.preferred_language === 'sw' ? 'sw' : 'en';
  let newsletterSubscribed = false;

  try {
    const userSnap = await getDoc(doc(db, 'users', userId));
    if (userSnap.exists()) {
      const data = userSnap.data() as Record<string, unknown>;
      if (typeof data.displayName === 'string' && data.displayName.trim()) {
        fullName = data.displayName.trim();
      }
      if (data.preferredLanguage === 'sw') {
        preferredLanguage = 'sw';
      }
      newsletterSubscribed = Boolean(data.newsletterSubscribed);

      try {
        const privSnap = await getDoc(doc(db, 'users', userId, 'private', 'info'));
        if (privSnap.exists()) {
          const pData = privSnap.data() as Record<string, unknown>;
          if (typeof pData.fullName === 'string' && pData.fullName.trim()) {
            fullName = pData.fullName.trim();
          }
          if (typeof pData.phone === 'string') {
            phone = pData.phone;
          }
        }
      } catch {
        // Ignore private doc lookup failure if unverified
      }
    }
  } catch {
    // Fall back to Firebase Auth metadata
  }

  const profile: MemberProfile | null =
    currentFb || authUser
      ? {
          id: userId,
          fullName,
          email,
          phone,
          preferredLanguage,
          newsletterSubscribed,
        }
      : null;

  return { profile, roles };
}

export async function updateOwnSupabaseProfile(
  userId: string,
  updates: {
    fullName: string;
    phone: string;
    preferredLanguage: Locale;
    newsletterSubscribed: boolean;
  },
): Promise<void> {
  const cleanName = updates.fullName.trim().slice(0, 140);
  const cleanPhone = updates.phone.trim().slice(0, 32);
  if (cleanName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  if (cleanPhone && !isValidKenyanOrIntlPhone(cleanPhone)) {
    throw new Error('Please enter a valid telephone number.');
  }

  const currentFb = auth.currentUser;
  if (!currentFb) {
    throw new Error('Please sign in again to update your profile.');
  }

  await updateProfile(currentFb, { displayName: cleanName }).catch(() => {});

  if (currentFb.emailVerified) {
    await syncFirebaseUserDocuments(currentFb, {
      fullName: cleanName,
      phone: cleanPhone,
      preferredLanguage: updates.preferredLanguage,
      newsletterSubscribed: updates.newsletterSubscribed,
    });
  }

  // Ensure /users/{uid}/private/info phone clears if emptied
  const privRef = doc(db, 'users', userId, 'private', 'info');
  try {
    const snap = await getDoc(privRef);
    if (snap.exists()) {
      await updateDoc(privRef, {
        fullName: cleanName,
        phone: cleanPhone,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}/private/info`);
  }
}

export async function syncOwnNewsletterPreference(
  subscribed: boolean,
  preferredLanguage: Locale,
): Promise<void> {
  const currentFb = auth.currentUser;
  if (!currentFb) {
    throw new Error('Please sign in to manage newsletter preferences.');
  }
  const userRef = doc(db, 'users', currentFb.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      await updateDoc(userRef, {
        newsletterSubscribed: subscribed,
        preferredLanguage,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${currentFb.uid}`);
  }
}
