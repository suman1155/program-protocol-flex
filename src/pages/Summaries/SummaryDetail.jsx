import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useProfile } from '@/hooks/useProfile';
import { getTableAccess } from '@/services/userPermissions';
import ApperIcon from '@/components/ApperIcon';
import { DetailSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import { ACTIVITY_STYLES, adherencePct, fmtDate, writeOk } from '@/lib/care';

export const route = { path: '/summaries/:id', layout: 'owner', access: 'authenticated' };

const FIELDS = ['Name', 'elder_c', 'summaryDate_c', 'moodSummary_c', 'activityLevel_c', 'medsTaken_c', 'medsMissed_c', 'avgPulse_c', 'avgSpo2_c', 'sleepHours_c', 'fullSummary_c'];

function Reading({ icon, label, value, unit }) {
  return (
    <div className="rounded-lg border border-border bg-background p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <ApperIcon name={icon} size={16} /> {label}
      </div>
      <p className="mt-1 font-heading text-2xl font-bold">
        {value ?? '—'}
        {value != null && unit && <span className="ml-1 text-base font-normal text-muted-foreground">{unit}</span>}
      </p>
    </div>
  );
}

export default function SummaryDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canUpdate, canDelete } = getTableAccess(profile, 'summaries_c');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: s, loading, error, run } = useFetch(
    () =>
      sdk
        .table('summaries_c')
        .select(FIELDS)
        .get(id)
        .then((r) => r.data),
    [id]
  );

  async function remove() {
    setDeleting(true);
    try {
      const res = await sdk.table('summaries_c').remove(s.Id);
      if (writeOk(res)) {
        toast.success('Summary deleted');
        navigate('/summaries');
      }
    } finally {
      setDeleting(false);
    }
  }

  const back = { to: '/summaries', label: 'Back to Daily summaries' };

  if (error) {
    return (
      <div>
        <PageHeader title="Daily summary" back={back} />
        <ErrorState message={error.message} onRetry={run} />
      </div>
    );
  }
  if (loading && s === undefined) {
    return (
      <div>
        <PageHeader title="Daily summary" back={back} />
        <DetailSkeleton />
      </div>
    );
  }
  if (!s) {
    return (
      <div>
        <PageHeader title="Daily summary" back={back} />
        <EmptyState icon="SearchX" title="We couldn't find that summary" description="It may have been deleted by another caregiver." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        back={back}
        title={s.Name}
        description={`${s.elder_c?.Name ?? 'Unknown'} · ${fmtDate(s.summaryDate_c)}`}
        actions={
          <>
            {canUpdate && (
              <Button variant="outline" asChild className="min-h-11">
                <Link to={`/summaries/${s.Id}/edit`}>
                  <ApperIcon name="Pencil" size={16} /> Edit
                </Link>
              </Button>
            )}
            {canDelete && (
              <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive">
                <ApperIcon name="Trash2" size={16} /> Delete
              </Button>
            )}
          </>
        }
      />

      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center gap-3">
            <CardTitle className="font-heading text-xl">How the day went</CardTitle>
            <Badge variant="outline" className={ACTIVITY_STYLES[s.activityLevel_c]}>{s.activityLevel_c} activity</Badge>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">Mood: {s.moodSummary_c || '—'}</p>
            <p className="text-lg leading-relaxed">{s.fullSummary_c || 'No written summary for this day.'}</p>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Reading icon="Pill" label="Medication taken" value={s.medsTaken_c != null ? `${adherencePct(s.medsTaken_c, s.medsMissed_c)}%` : null} />
          <Reading icon="BedDouble" label="Sleep" value={s.sleepHours_c} unit="hours" />
          <Reading icon="HeartPulse" label="Average pulse" value={s.avgPulse_c} unit="bpm" />
          <Reading icon="Droplets" label="Average SpO2" value={s.avgSpo2_c} unit="%" />
        </div>
        {s.medsMissed_c > 0 && (
          <p className="rounded-md border border-warning-border bg-warning-muted px-4 py-3 text-sm">
            {s.medsMissed_c} medication{s.medsMissed_c > 1 ? 's were' : ' was'} missed this day. Check the reminders to see if the timing needs adjusting.
          </p>
        )}
      </div>

      <ConfirmDelete
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        busy={deleting}
        title={`Delete "${s.Name}"?`}
        description="The summary disappears for every caregiver and it can't be undone."
        onConfirm={remove}
      />
    </div>
  );
}
