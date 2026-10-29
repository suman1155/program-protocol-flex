import { PageHeader } from '@/components/care/CareParts';
import SummaryForm from './SummaryForm';

export const route = { path: '/summaries/new', layout: 'owner', access: "['Primary_c','Family_c'].includes(profile)" };

export default function SummaryNew() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={{ to: '/summaries', label: 'Back to Daily summaries' }}
        title="Add a daily summary"
        description="Usually the robot sends these. Add one by hand if a day was missed."
      />
      <SummaryForm />
    </div>
  );
}
