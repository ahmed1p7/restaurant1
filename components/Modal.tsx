
import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import Card from './Card';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, footer }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  // Accessibility: trap focus + ESC to close
  useEffect(() => {
    if (!isOpen) return;

    // Save currently focused element to restore it later
    previouslyFocusedRef.current = document.activeElement as HTMLElement;

    // Focus the first focusable element inside the modal
    const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusables = cardRef.current?.querySelectorAll<HTMLElement>(focusableSelector);
    if (focusables && focusables.length > 0) {
      focusables[0].focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // ESC closes the modal
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      // Trap focus inside the modal
      if (e.key === 'Tab' && focusables && focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    // Prevent body scroll while modal is open
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      // Restore focus to the previously focused element
      previouslyFocusedRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex justify-center items-center p-4 transition-all duration-300"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="w-full max-w-lg dark:bg-dark-card dark:border-dark-border border-2 animate-slide-up shadow-2xl overflow-hidden bg-white rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-neutral dark:border-gray-700 flex justify-between items-center bg-white dark:bg-dark-card">
          <h2 id="modal-title" className="text-xl font-black text-primary-dark dark:text-white tracking-tight">{title}</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-neutral-dark dark:text-gray-400 opacity-60 hover:bg-muted dark:hover:bg-gray-800 hover:opacity-100 transition-all"
            aria-label="close"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6 max-h-[70vh] overflow-y-auto bg-white dark:bg-dark-card">
          {children}
        </div>
        {footer && (
          <div className="p-4 bg-muted dark:bg-gray-800 border-t border-neutral dark:border-gray-700 flex justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
