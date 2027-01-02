import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import { dark } from '@clerk/ui/themes';
import { CLERK_PUBLISHABLE_KEY, isClerkConfigured } from './lib/authConfig';
import App from './App';
import './index.css';

const rootEl = document.getElementById('root')!;
const appOrigin = typeof window !== 'undefined' ? window.location.origin : '/';

createRoot(rootEl).render(
  <StrictMode>
    {isClerkConfigured && CLERK_PUBLISHABLE_KEY ? (
      <ClerkProvider
        publishableKey={CLERK_PUBLISHABLE_KEY}
        signInForceRedirectUrl={appOrigin}
        signUpForceRedirectUrl={appOrigin}
        signInFallbackRedirectUrl={appOrigin}
        signUpFallbackRedirectUrl={appOrigin}
        afterSignOutUrl={appOrigin}
        appearance={{
          theme: dark,
          variables: {
            colorPrimary: '#FFD400',
            colorPrimaryForeground: '#0A0A0A',
            colorBackground: '#141414',
            colorInput: '#0A0A0A',
            colorInputForeground: '#FFFFFF',
            colorForeground: '#FFFFFF',
            colorMutedForeground: '#A3A3A3',
            borderRadius: '0.5rem',
          },
        }}
      >
        <App />
      </ClerkProvider>
    ) : (
      <App />
    )}
  </StrictMode>
);
