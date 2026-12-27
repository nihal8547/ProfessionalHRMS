import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button, Dialog, Logo } from '@/components/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    // 1. Check if already installed & running as standalone PWA
    const standaloneMode = 
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    
    setIsStandalone(standaloneMode);
    if (standaloneMode) return;

    // 2. Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent);
    const isSafariBrowser = /safari/.test(userAgent) && !/chrome|crios|fxios/.test(userAgent);
    const iOSSafari = isAppleDevice && isSafariBrowser;
    setIsIOS(iOSSafari);

    // Check if dismissed previously during current session
    const isDismissed = sessionStorage.getItem('pwa_prompt_dismissed');

    // 3. Listen for Android / Chrome / Edge native install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!isDismissed) {
        // Show banner after 3 seconds of usage
        setTimeout(() => setIsVisible(true), 3000);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // If on iOS and not dismissed, show after 4 seconds
    if (iOSSafari && !isDismissed) {
      setTimeout(() => setIsVisible(true), 4000);
    }

    // Custom event to force-open install prompt from header / drawer
    const handleManualOpen = () => {
      setIsVisible(true);
      if (iOSSafari) setShowIOSGuide(true);
    };
    window.addEventListener('pwa:open_install', handleManualOpen);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('pwa:open_install', handleManualOpen);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      // Trigger native browser install prompt
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsVisible(false);
        setDeferredPrompt(null);
      }
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setShowIOSGuide(false);
    sessionStorage.setItem('pwa_prompt_dismissed', 'true');
  };

  // Do not render anything if already installed
  if (isStandalone || !isVisible) return null;

  return (
    <>
      <aside
        aria-label="Install the app"
        className="fixed inset-x-4 bottom-[84px] z-40 rounded-2xl bg-card p-5 text-card-foreground shadow-2xl ring-1 ring-border print:hidden sm:left-auto sm:right-6 sm:w-96 md:bottom-6"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-sidebar"><Logo compact /></span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">Put Alfa HRMS on your home screen</p>
            <p className="mt-0.5 text-sm text-muted-foreground">Punch in and show your ID card with one tap.</p>
          </div>
          <button type="button" onClick={handleDismiss} aria-label="Close" className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4 flex gap-2.5">
          <Button className="flex-1" onClick={handleInstallClick}>Install</Button>
          <Button variant="outline" onClick={handleDismiss}>Not now</Button>
        </div>
      </aside>

      <Dialog
        open={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title="Install on iPhone or iPad"
        footer={<Button onClick={() => setShowIOSGuide(false)}>Got it</Button>}
      >
        <ol className="list-decimal space-y-3 pl-5">
          <li>Tap the Share button at the bottom of Safari.</li>
          <li>Scroll down and tap <b className="font-medium">Add to Home Screen</b>.</li>
        </ol>
      </Dialog>
    </>
  );
}
