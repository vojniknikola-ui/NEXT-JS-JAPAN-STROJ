'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { XIcon } from '@/lib/icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

export default function Modal({ isOpen, onClose, title, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  return (
    <dialog ref={dialog} aria-label={title} onCancel={onClose}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-xl border border-white/15 bg-panel px-4 pb-5 text-white shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:px-6 sm:pb-6">
      {isOpen && (
        <>
          <div className="sticky top-0 mb-4 flex items-center justify-between gap-2 border-b border-white/10 bg-panel py-2">
            <h3 className="text-xl font-bold text-neutral-100">{title}</h3>
            <button type="button" onClick={onClose} aria-label="Zatvori"
              className="action action-icon shrink-0 text-neutral-300 hover:bg-white/10">
              <XIcon className="size-6" />
            </button>
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}
