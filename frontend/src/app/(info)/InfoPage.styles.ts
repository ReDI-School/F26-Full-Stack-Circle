import { tv } from '@/config/tv';

export const infoPageStyles = tv({
  slots: {
    root: [
      'flex',
      'flex-1',
      'flex-col',
      'w-full',
      'min-w-0',
      'mb-0',
      '[&>section:first-child_h1]:text-[38px]',
      '[&>section:first-child_h1]:px-6',
      '[&>section:first-child_p]:px-6',
      '[&>section:first-child_p]:max-w-none',
      '[&>section:first-child_p]:text-[#eaf6fa]',
      '[&>section:last-child]:mt-auto',
      '[&>section:last-child]:mb-0',
      '[&>section:last-child]:shrink-0',
      '[&>section:last-child_h2]:px-6',
      '[&>section:last-child_p]:px-6',

      //reset the X padding of the banners
      'max-sm:[&>section:last-child_h2]:px-0',
      'max-sm:[&>section:last-child_p]:px-0',
      'max-sm:[&>section:first-child_h1]:px-0',
      'max-sm:[&>section:first-child_p]:px-0',
    ],
    body: ['flex-1', 'w-full', 'max-w-[1140px]', 'mx-auto', 'py-7', 'px-15', 'max-lg:px-0'],
    content: ['grid', 'list-none', 'grid-cols-1', 'gap-5', 'p-0', 'md:grid-cols-2'],
  },
});
