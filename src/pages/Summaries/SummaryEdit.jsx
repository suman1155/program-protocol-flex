import { useParams } from 'react-router-dom';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { DetailSkeleton } from '@/components/PageSkeleton';
import { EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import SummaryForm from './SummaryForm';

export const route = { path: '/summaries/:id/edit', layout: 'owner', access: "['Primary_c','Family_c'].includes(profile)" };

const FIELDS = ['Name', 'elder_c', 'summaryDate_c', 'moodSummary_c', 'activityLevel_c', 'medsTaken_c', 'medsMissed_c', 'avgPulse_c', 'avgSpo2_c', 'sleepHours_c', 'fullSummary_c'];

export default function SummaryEdit() {
  const { id } = useParams();
  const { data: record, loading, error, run } = useFetch(
    () =>
      sdk
        .table('summaries_c')
        .select(FIELDS)
        .get(id)
        .then((r) => r.data),
    [id]
  );
  const back = { to: `/summaries/${id}`, label: 'Back to summary' };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader back={back} title="Edit daily summary" />
      {error ? (
        <ErrorState message={error.message} onRetry={run} />
      ) : loading && record === undefined ? (
        <DetailSkeleton />
      ) : !record ? (
        <EmptyState icon="SearchX" title="We couldn't find that summary" description="It may have been deleted by another caregiver." />
      ) : (
        <SummaryForm record={record} />
      )}
    </div>
  );
}
