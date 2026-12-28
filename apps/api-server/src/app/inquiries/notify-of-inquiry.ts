import type { PrismaService } from '../prisma.service';

/**
 * Tells the admin in Telegram that an inquiry came. The visitor's name, contact
 * and message are not sent: they are read in the admin panel.
 *
 * Never throws: the inquiry is stored by now, the visitor must not see an error.
 */
export async function notifyOfInquiry(
  prisma: PrismaService,
  propertyId: string,
) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;

  try {
    const title = await prisma.translation.findFirst({
      where: { entityId: propertyId, lang: 'EN', field: 'title' },
    });
    const adminPanel = process.env.ADMIN_PANEL_URL || 'http://localhost:4300';
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: `New inquiry: ${title?.content ?? 'a property'}\n${adminPanel}`,
          link_preview_options: { is_disabled: true },
        }),
        // The visitor waits for this.
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!res.ok) console.error(`Telegram refused the message: ${res.status}`);
  } catch (error) {
    // The name only: the text of an error can hold the address with the token.
    console.error('No message to Telegram:', (error as Error).name);
  }
}
