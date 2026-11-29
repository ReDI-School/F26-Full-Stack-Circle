import { Button } from '@/components';

interface InterestCtaProps {
  pending: boolean;
  submitHandler: () => void;
}

const InterestCta = ({ pending, submitHandler }: InterestCtaProps) => (
  <div>
    <Button variant="secondary" stretch disabled={pending} aria-busy={pending} onClick={submitHandler}>
      👋 I&apos;m interested
    </Button>
    <p className="mt-2 text-center text-[12px] text-placeholder">
      The seller gets notified and can reply in your inbox. Payment and pickup — you settle
      together.
    </p>
  </div>
);

export default InterestCta;
