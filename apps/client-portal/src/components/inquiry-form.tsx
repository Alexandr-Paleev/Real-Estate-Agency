'use client';

import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { pagePath } from '@/lib/addresses';
import { DEMO, inLang } from '@/lib/labels';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

const TEXTS = {
  EN: {
    question: 'Interested in this property?',
    invitation: 'Contact our agent today',
    open: 'Inquire Now',
    name: 'Your name',
    contact: 'Phone, email or messenger',
    viewing: 'Day of a viewing (optional)',
    message: 'Message (optional)',
    send: 'Send',
    sending: 'Sending...',
    cancel: 'Cancel',
    privacy: 'What happens to your data',
    sent: 'Thank you! Your inquiry has been sent.',
    failed: 'Could not send the inquiry. Please try again.',
    tooMany: 'Too many inquiries from your network. Please try again later.',
  },
  RU: {
    question: 'Заинтересовал объект?',
    invitation: 'Свяжитесь с нашим агентом',
    open: 'Оставить заявку',
    name: 'Ваше имя',
    contact: 'Телефон, почта или мессенджер',
    viewing: 'День показа (необязательно)',
    message: 'Сообщение (необязательно)',
    send: 'Отправить',
    sending: 'Отправляем...',
    cancel: 'Отмена',
    privacy: 'Что будет с вашими данными',
    sent: 'Спасибо! Заявка отправлена.',
    failed: 'Не удалось отправить заявку. Попробуйте ещё раз.',
    tooMany: 'Слишком много заявок из вашей сети. Попробуйте позже.',
  },
  TH: {
    question: 'สนใจอสังหาริมทรัพย์นี้ไหม',
    invitation: 'ติดต่อตัวแทนของเราวันนี้',
    open: 'สอบถามเลย',
    name: 'ชื่อของคุณ',
    contact: 'โทรศัพท์ อีเมล หรือแอปแชต',
    viewing: 'วันที่ต้องการเข้าชม (ไม่บังคับ)',
    message: 'ข้อความ (ไม่บังคับ)',
    send: 'ส่ง',
    sending: 'กำลังส่ง...',
    cancel: 'ยกเลิก',
    privacy: 'ข้อมูลของคุณถูกใช้อย่างไร',
    sent: 'ขอบคุณ เราได้รับข้อความของคุณแล้ว',
    failed: 'ส่งไม่สำเร็จ กรุณาลองอีกครั้ง',
    tooMany: 'มีการส่งข้อความจากเครือข่ายของคุณมากเกินไป กรุณาลองใหม่ภายหลัง',
  },
};

class TooManyError extends Error {}

async function sendInquiry(inquiry: Record<string, FormDataEntryValue>) {
  const res = await fetch(`${API_URL}/api/inquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(inquiry),
  });
  if (res.status === 429) throw new TooManyError();
  if (!res.ok) throw new Error(`Failed to send the inquiry: ${res.status}`);
}

interface InquiryFormProps {
  propertyId: string;
  lang: string;
}

export function InquiryForm({ propertyId, lang }: InquiryFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const mutation = useMutation({ mutationFn: sendInquiry });
  const t = TEXTS[lang === 'RU' || lang === 'TH' ? lang : 'EN'];
  const field =
    'mt-1 w-full rounded-md border border-input bg-background px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { viewing, message, ...fields } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    mutation.mutate({
      ...fields,
      // In English for the admin, as the admin panel is.
      message: viewing ? `Viewing on ${viewing}. ${message}` : message,
      propertyId,
    });
  };

  return (
    <div className="mt-auto p-6 bg-muted/50 rounded-2xl border">
      {mutation.isSuccess ? (
        <p role="status" className="font-bold text-lg">
          {t.sent}
        </p>
      ) : (
        <>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <p className="text-sm text-muted-foreground mb-1">{t.question}</p>
              <p className="font-bold text-lg">{t.invitation}</p>
            </div>
            {!isOpen && (
              <Button
                size="lg"
                className="w-full md:w-auto whitespace-nowrap text-lg rounded-xl"
                onClick={() => setIsOpen(true)}
              >
                {t.open}
              </Button>
            )}
          </div>

          {isOpen && (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">
                {t.name}
                <input
                  name="name"
                  required
                  maxLength={100}
                  autoComplete="name"
                  autoFocus
                  className={field}
                />
              </label>
              <label className="block text-sm font-medium">
                {t.contact}
                <input
                  name="contact"
                  required
                  maxLength={200}
                  className={field}
                />
              </label>
              <label className="block text-sm font-medium">
                {t.viewing}
                <input
                  name="viewing"
                  type="date"
                  // Today where the visitor is: Swedish dates are 2027-01-31.
                  min={new Date().toLocaleDateString('sv')}
                  className={field}
                />
              </label>
              <label className="block text-sm font-medium">
                {t.message}
                <textarea
                  name="message"
                  maxLength={1900}
                  rows={3}
                  className={field}
                />
              </label>
              {mutation.isError && (
                <p role="alert" className="text-sm text-red-700">
                  {mutation.error instanceof TooManyError
                    ? t.tooMany
                    : t.failed}
                </p>
              )}
              {/* In a new tab: what is typed here stays. */}
              <a
                href={pagePath(lang, '/privacy')}
                target="_blank"
                className="block text-sm underline"
              >
                {t.privacy}
              </a>
              <p className="text-sm">{inLang(DEMO, lang)}</p>
              <div className="flex gap-3">
                <Button type="submit" disabled={mutation.isPending}>
                  {mutation.isPending ? t.sending : t.send}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (mutation.isError) mutation.reset();
                    setIsOpen(false);
                  }}
                >
                  {t.cancel}
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
