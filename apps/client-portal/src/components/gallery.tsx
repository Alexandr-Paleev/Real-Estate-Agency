'use client';

import { useRef } from 'react';
import { inLang } from '@/lib/labels';
import { Photo } from './photo';

interface GalleryProps {
  photos: string[];
  title: string;
  lang: string;
}

const BUTTON =
  'absolute h-12 w-12 rounded-full bg-black/60 text-2xl text-white hover:bg-black';

export function Gallery({ photos, title, lang }: GalleryProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);

  const open = (index: number) => {
    dialog.current?.showModal();
    strip.current?.scrollTo({ left: index * strip.current.clientWidth });
  };
  const move = (step: number) =>
    strip.current?.scrollBy({
      left: step * strip.current.clientWidth,
      behavior: 'smooth',
    });

  return (
    <div className="grid grid-cols-3 gap-4 content-start">
      {photos.map((photo, index) => (
        <button
          key={index}
          onClick={() => open(index)}
          aria-label={`${inLang({ EN: 'Enlarge photo', RU: 'Увеличить фото', TH: 'ขยายภาพ' }, lang)} ${index + 1}`}
          className="relative aspect-video overflow-hidden rounded-lg shadow-md first:col-span-3 first:rounded-2xl first:shadow-2xl"
        >
          <Photo
            src={photo}
            alt={index ? `${title} ${index + 1}` : title}
            sizes={
              index
                ? '(min-width: 1024px) 17vw, 33vw'
                : '(min-width: 1024px) 50vw, 100vw'
            }
            priority={index === 0}
            className="object-cover"
          />
        </button>
      ))}

      {/* A finger or a trackpad moves the strip itself. */}
      <dialog
        ref={dialog}
        aria-label={title}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') move(-1);
          if (event.key === 'ArrowRight') move(1);
        }}
        className="h-screen max-h-none w-screen max-w-none bg-black/90"
      >
        <div
          ref={strip}
          className="flex h-full snap-x snap-mandatory overflow-x-auto"
        >
          {photos.map((photo, index) => (
            <div
              key={index}
              className="relative h-full w-full shrink-0 snap-center"
            >
              <Photo
                src={photo}
                alt={`${title} ${index + 1}`}
                sizes="100vw"
                className="object-contain"
              />
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button
              onClick={() => move(-1)}
              aria-label={inLang(
                { EN: 'Previous', RU: 'Назад', TH: 'ก่อนหน้า' },
                lang,
              )}
              className={`${BUTTON} left-4 top-1/2`}
            >
              ‹
            </button>
            <button
              onClick={() => move(1)}
              aria-label={inLang(
                { EN: 'Next', RU: 'Вперёд', TH: 'ถัดไป' },
                lang,
              )}
              className={`${BUTTON} right-4 top-1/2`}
            >
              ›
            </button>
          </>
        )}
        <button
          autoFocus
          onClick={() => dialog.current?.close()}
          aria-label={inLang({ EN: 'Close', RU: 'Закрыть', TH: 'ปิด' }, lang)}
          className={`${BUTTON} right-4 top-4`}
        >
          ×
        </button>
      </dialog>
    </div>
  );
}
