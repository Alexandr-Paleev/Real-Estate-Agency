import { Header } from '@/components/header';
import { alternates } from '@/lib/addresses';

const TEXTS = {
  EN: [
    'Your personal data',
    'Phuket Estate is a demonstration project. The inquiry form stores your name, contact and message, the property and the time.',
    'They are for answering you only, not for advertising, and are not sold. The owner of the site reads them after a login. The site runs on Vercel, its database on Neon, in Frankfurt, Germany.',
    'An inquiry is stored until the owner deletes it. To get a copy, correct or delete yours earlier, send another inquiry with the same contact and say so.',
    'The network (IP) address of your device is seen by everything this site loads from: the site itself, its API, which counts inquiries by it, the sites where the photos of properties are, OpenStreetMap and unpkg for the map.',
    'If you search in your own words, they go to Cloudflare, whose AI model turns them into filters. This site does not store them.',
  ],
  RU: [
    'Ваши персональные данные',
    'Phuket Estate - демонстрационный проект. Форма заявки сохраняет ваше имя, контакт и сообщение, объект и время.',
    'Они нужны только для ответа вам, не для рекламы, и не продаются. Их читает владелец сайта после входа по паролю. Сайт работает на Vercel, база данных - на Neon, во Франкфурте, Германия.',
    'Заявка хранится, пока владелец её не удалит. Чтобы получить копию, исправить или удалить свою раньше, отправьте ещё одну заявку с тем же контактом и напишите об этом.',
    'Сетевой адрес (IP) вашего устройства видят все, откуда загружается сайт: сам сайт, его API, который считает по нему заявки, сайты, где лежат фотографии объектов, а также OpenStreetMap и unpkg - для карты.',
    'Если вы ищете своими словами, они уходят в Cloudflare: его модель ИИ превращает их в фильтры. Этот сайт их не хранит.',
  ],
  TH: [
    'ข้อมูลส่วนบุคคลของคุณ',
    'Phuket Estate เป็นโครงการสาธิต แบบฟอร์มสอบถามจัดเก็บชื่อ ช่องทางติดต่อ ข้อความ อสังหาริมทรัพย์ และเวลา',
    'ข้อมูลใช้เพื่อตอบคุณเท่านั้น ไม่ใช้เพื่อการโฆษณาและไม่ถูกขาย เจ้าของเว็บไซต์อ่านได้หลังจากเข้าสู่ระบบ เว็บไซต์ทำงานบน Vercel และฐานข้อมูลอยู่บน Neon ที่แฟรงก์เฟิร์ต ประเทศเยอรมนี',
    'ข้อสอบถามถูกจัดเก็บจนกว่าเจ้าของจะลบ หากต้องการสำเนา แก้ไข หรือลบก่อนหน้านั้น กรุณาส่งข้อสอบถามอีกครั้งด้วยช่องทางติดต่อเดิมและแจ้งความต้องการ',
    'ที่อยู่เครือข่าย (IP) ของอุปกรณ์ของคุณถูกเห็นโดยทุกแหล่งที่เว็บไซต์โหลดข้อมูล ได้แก่ ตัวเว็บไซต์ API ของเว็บไซต์ซึ่งใช้นับจำนวนการสอบถาม เว็บไซต์ที่เก็บภาพถ่ายอสังหาริมทรัพย์ และ OpenStreetMap กับ unpkg สำหรับแผนที่',
    'หากคุณค้นหาด้วยคำพูดของคุณเอง ข้อความจะถูกส่งไปยัง Cloudflare ซึ่งโมเดล AI จะแปลงเป็นตัวกรอง เว็บไซต์นี้ไม่จัดเก็บข้อความนั้น',
  ],
};

const textsIn = (lang: string) =>
  TEXTS[lang === 'RU' || lang === 'TH' ? lang : 'EN'];

interface PageProps {
  searchParams: Promise<{ lang?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps) {
  const { lang = 'EN' } = await searchParams;
  return {
    title: `${textsIn(lang)[0]} - Phuket Estate`,
    alternates: alternates(lang, '/privacy'),
  };
}

export default async function PrivacyPage({ searchParams }: PageProps) {
  const { lang = 'EN' } = await searchParams;
  const [title, ...paragraphs] = textsIn(lang);

  return (
    <div className="min-h-screen bg-background">
      <Header currentLang={lang} />
      <main className="container mx-auto max-w-2xl px-4 py-8 space-y-4">
        <h1 className="text-3xl font-bold">{title}</h1>
        {paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </main>
    </div>
  );
}
