import { useEffect } from 'react';
import { useClerk, useUser } from '@clerk/clerk-react';
import { MVGR_DOMAIN, isMvgrEmail } from '../../lib/mvgr';

export interface ClerkSyncUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
}

interface ClerkBridgeProps {
  onSignedIn: (user: ClerkSyncUser) => void;
  onRejectedNonMvgr: (email: string) => void;
  onSignedOut: () => void;
  registerSignOut: (fn: () => Promise<void>) => void;
}

/**
 * Syncs Clerk session state into HackStation when VITE_CLERK_PUBLISHABLE_KEY is configured.
 * Strictly enforces @mvgrce.edu.in university emails.
 */
export function ClerkBridge({
  onSignedIn,
  onRejectedNonMvgr,
  onSignedOut,
  registerSignOut,
}: ClerkBridgeProps) {
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();

  useEffect(() => {
    registerSignOut(async () => {
      await signOut();
    });
  }, [registerSignOut, signOut]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !user) {
      onSignedOut();
      return;
    }
    const email = user.primaryEmailAddress?.emailAddress || '';
    if (!isMvgrEmail(email)) {
      onRejectedNonMvgr(email || `non-@${MVGR_DOMAIN} account`);
      return;
    }
    const name =
      user.fullName ||
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      email.split('@')[0] ||
      'MVGR Builder';
    onSignedIn({
      id: user.id,
      email,
      name,
      avatarUrl: user.imageUrl || '',
    });
  }, [isLoaded, isSignedIn, user, onSignedIn, onRejectedNonMvgr, onSignedOut]);

  return null;
}
