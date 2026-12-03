import type { Metadata } from 'next';

import InfoPage from '@/app/(info)/InfoPage';
import StepCard from '@/components/StepCard/StepCard';
import { infoPages } from '@/content/info';
import { infoPageStyles } from '@/app/(info)/InfoPage.styles';

const content = infoPages.howToSell;

export const metadata: Metadata = {
  title: `${content.title} | ReDiCycle`,
  description: content.subline,
};

const HowToSellPage = () => {
  const styles = infoPageStyles();
  return (
    <InfoPage title={content.title} subline={content.subline} cta={content.cta}>
      <ol className={styles.content()}>
        {content.steps.map((step) => (
          <li key={step.step}>
            <StepCard markerType="number" step={step.step} title={step.title} text={step.text} />
          </li>
        ))}
      </ol>
    </InfoPage>
  );
};

export default HowToSellPage;
