'use client';

import React, { useEffect, useRef, useState } from 'react';

type CopyMorphButtonProps = {
  getText: () => string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  ariaLabel?: string;
  title?: string;
  className?: string;
  iconOnlyOnMobile?: boolean;
};

let lastAnnouncement = '';

export function CopyMorphButton({
  getText,
  label = '复制',
  copiedLabel = '已复制',
  failedLabel = '复制失败',
  ariaLabel,
  title,
  className = '',
}: CopyMorphButtonProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const announce = (msg: string) => {
    let next = msg;
    if (next === lastAnnouncement) {
      next += '\u00A0';
    }
    lastAnnouncement = next;
    setAnnouncement('');
    requestAnimationFrame(() => setAnnouncement(next));
  };

  const handleCopy = async () => {
    const text = getText().trim();
    if (!text) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      announce(copiedLabel);
    } catch {
      setStatus('failed');
      announce(failedLabel);
    }

    timerRef.current = setTimeout(() => {
      setStatus('idle');
      setAnnouncement('');
    }, 2000);
  };

  const isFeedback = status !== 'idle';

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel || label}
        title={title || label}
        className={`inline-flex min-h-6 min-w-6 items-center justify-center gap-1.5 rounded-full transition-all duration-200 active:scale-95 ${className}`}
      >
        <span className="morph-swap">
          {/* Default Idle State */}
          <span className={`morph-layer ${isFeedback ? 'morph-layer-hidden' : 'morph-layer-visible'}`}>
            <svg
              className="h-3.5 w-3.5 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <span>{label}</span>
          </span>

          {/* Copied / Failed Morph State */}
          <span
            className={`morph-layer ${isFeedback ? 'morph-layer-visible' : 'morph-layer-hidden'} ${
              status === 'failed' ? 'text-rose-500' : 'text-emerald-500'
            }`}
          >
            {status === 'failed' ? (
              <svg className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
              </svg>
            )}
            <span className="font-medium">{status === 'failed' ? failedLabel : copiedLabel}</span>
          </span>
        </span>
      </button>

      {/* Screen reader live status outside the button */}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </span>
  );
}
