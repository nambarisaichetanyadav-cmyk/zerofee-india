import { useEffect } from 'react';
import { useClerk, useUser } from '@clerk/clerk-react';

export interface ClerkSyncUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
}

interface ClerkBridgeProps {
  onSignedIn: (user: ClerkSyncUser) => void;
  onSignedOut: () => void;
  registerSignOut: (fn: () => Promise<void>) => void;
}

/**
 * Syncs Clerk session state (including Google Sign-In) into HackStation.
 * Open to all students from any college or email provider.
 */
export function ClerkBridge({
  onSignedIn,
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
    const name =
      user.fullName ||
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      email.split('@')[0] ||
      'Student Builder';
    onSignedIn({
      id: user.id,
      email,
      name,
      avatarUrl: user.imageUrl || '',
    });
  }, [isLoaded, isSignedIn, user, onSignedIn, onSignedOut]);

  return null;
}
