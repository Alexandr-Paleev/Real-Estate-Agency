import { useEffect, useLayoutEffect, useRef, type ComponentProps } from 'react';

interface ModalProps extends ComponentProps<'dialog'> {
  onEscape: () => void;
}

/**
 * A window over the whole page. The browser keeps the keyboard inside it and
 * gives the focus back to the button that opened it.
 */
export function Modal({ onEscape, className, ...props }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  // Not useEffect: that one ends after the window has left the page, too late
  // to give the focus back.
  useLayoutEffect(() => {
    const window = dialog.current;
    window?.showModal();
    return () => window?.close();
  }, []);

  // Not the dialog's own `cancel`: a page can stop only the first of two, and
  // a file chooser closed without a choice sends one too.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onEscape();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onEscape]);

  return (
    <dialog
      ref={dialog}
      closedby="none"
      {...props}
      className={`h-full max-h-none w-full max-w-none bg-black/50 backdrop-blur-sm backdrop:bg-transparent ${className}`}
    />
  );
}
