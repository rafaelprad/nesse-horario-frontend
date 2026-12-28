import React, { useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';

interface TurnstileWidgetProps {
  onVerify: (token: string) => void;
  resetKey?: number;
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

export const TurnstileWidget: React.FC<TurnstileWidgetProps> = ({ onVerify, resetKey = 0 }) => {
  const siteKey = process.env.REACT_APP_TURNSTILE_SITE_KEY || '';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!siteKey) return;

    const renderWidget = () => {
      if (!containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token: string) => onVerify(token),
        'expired-callback': () => onVerify(''),
        'error-callback': () => onVerify('')
      });
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const scriptId = 'cf-turnstile-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = renderWidget;
      document.head.appendChild(script);
    } else {
      const timer = window.setInterval(() => {
        if (window.turnstile) {
          window.clearInterval(timer);
          renderWidget();
        }
      }, 250);
      return () => window.clearInterval(timer);
    }
  }, [siteKey, resetKey, onVerify]);

  if (!siteKey) {
    return (
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', my: 0.5 }}>
        Proteção anti-bot pronta (configurar REACT_APP_TURNSTILE_SITE_KEY em produção).
      </Typography>
    );
  }

  return <Box ref={containerRef} sx={{ my: 1.5 }} />;
};
