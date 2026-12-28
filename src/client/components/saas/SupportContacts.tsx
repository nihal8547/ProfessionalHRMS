import { KeyValues } from '@/components/ui';

const PHONE = '+974 30954643';
const EMAIL = 'info@webbea.qa';

export const whatsappLink = (text: string) => `https://wa.me/97430954643?text=${encodeURIComponent(text)}`;
export const supportMail = (subject: string) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`;

const link = '-my-3 inline-flex min-h-[2.75rem] items-center text-primary hover:underline';

/** Phone and email of the Alfa HRMS team. */
export function SupportContacts({ message }: { message: string }) {
  return (
    <KeyValues
      items={[
        ['WhatsApp', <a key="w" className={link} href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">{PHONE}</a>],
        ['Call', <a key="c" className={link} href="tel:+97430954643">{PHONE}</a>],
        ['Email', <a key="e" className={link} href={supportMail(message)}>{EMAIL}</a>]
      ]}
    />
  );
}
