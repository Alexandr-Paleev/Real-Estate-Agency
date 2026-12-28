/**
 * Links that open a chat with the agency with `text` already written.
 * A messenger whose variable is empty has none.
 */
export function chats(text: string) {
  const { CONTACT_WHATSAPP, CONTACT_TELEGRAM, CONTACT_LINE } = process.env;
  const query = `?text=${encodeURIComponent(text)}`;
  return [
    CONTACT_WHATSAPP && {
      name: 'WhatsApp',
      href: `https://wa.me/${CONTACT_WHATSAPP.replace(/\D/g, '')}${query}`,
    },
    CONTACT_TELEGRAM && {
      name: 'Telegram',
      href: `https://t.me/${CONTACT_TELEGRAM.replace('@', '')}${query}`,
    },
    CONTACT_LINE && {
      name: 'LINE',
      href: `https://line.me/R/oaMessage/${encodeURIComponent(CONTACT_LINE)}/${query}`,
    },
  ].filter((chat) => !!chat);
}
