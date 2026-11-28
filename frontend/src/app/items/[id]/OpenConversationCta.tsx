import Link from 'next/link';
import { buttonStyles } from '@/components/Button/Button.styles';

const OpenConversationCta = () => (
  <Link
    href="/inbox"
    className={buttonStyles({
      variant: 'ghost',
      stretch: true,
      class: 'inline-flex items-center justify-center',
    })}
  >
    💬 Open conversation
  </Link>
);

export default OpenConversationCta;
