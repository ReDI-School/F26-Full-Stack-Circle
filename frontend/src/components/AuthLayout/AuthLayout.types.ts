import type { ReactNode } from 'react';

export interface AuthLayoutProps {
  /**
   * The big headline on the dark left column
   */
  title: string;

  /**
   * The paragraph under the headline
   */
  description: string;

  /**
   * The form shown in the right column
   */
  children: ReactNode;
}
