import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useProfile } from '@/hooks/useProfile';
import { getTableAccess } from '@/services/userPermissions';
import { formatRelativeTime } from '@/utils/date';
import ApperIcon from '@/components/ApperIcon';
import { DetailSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import CheckInFormDialog from './CheckInFormDialog';
import { MOOD_ICONS, MOOD_STYLES, fmtDate, writeOk } from '@/lib/care';

export const route = { path: '/checkins/:id', layout: 'owner', access: 'authenticated' };

const FIELDS = ['Name', 'elder_c', 'loggedAt_c', 'mood_c', 'transcript_c'];

export default function CheckInDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canUpdate, canDelete } = getTableAccess(profile, 'logs_c');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: l, loading, error, run } = useFetch(
    () =>
      sdk
        .table('logs_c')
        .select(FIELDS)
        .get(id)
        .then((r) => r.data),
    [id]
  );

  async function remove() {
    setDeleting(true);
    try {
      const res = await sdk.table('logs_c').remove(l.Id);
      if (writeOk(res)) {
        toast.success('Check-in deleted');
        navigate('/checkins');
      }
    } finally {
      setDeleting(false);
    }
  }

  const back = { to: '/checkins', label: 'Back to Check-ins' };

  if (error) {
    return (
      <div>
        <PageHeader title="Check-in" back={back} />
        <ErrorState message={error.message} onRetry={run} />
      </div>
    );
  }
  if (loading && l === undefined) {
    return (
      <div>
        <PageHeader title="Check-in" back={back} />
        <DetailSkeleton />
      </div>
    );
  }
  if (!l) {
    return (
      <div>
        <PageHeader title="Check-in" back={back} />
        <EmptyState icon="SearchX" title="We couldn't find that check-in" description="It may have been deleted by another caregiver." />
      </div>
    );
  }

  const turns = (l.transcript_c || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(':');
      const speaker = idx > 0 && idx < 24 ? line.slice(0, idx) : '';
      return { speaker, text: speaker ? line.slice(idx + 1).trim() : line };
    });

  return (
    <div>
      <PageHeader
        back={back}
        title={l.Name}
        description={`${l.elder_c?.Name ?? 'Unknown'} · ${fmtDate(l.loggedAt_c)} · ${formatRelativeTime(l.loggedAt_c)}`}
        actions={
          <>
            <Badge variant="outline" className={MOOD_STYLES[l.mood_c]}>
              <ApperIcon name={MOOD_ICONS[l.mood_c] ?? 'Meh'} size={14} className="mr-1" />
              {l.mood_c}
            </Badge>
            {canUpdate && (
              <Button variant="outline" onClick={() => setEditOpen(true)} className="min-h-11">
                <ApperIcon name="Pencil" size={16} /> Edit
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

      <Card className="mx-auto max-w-3xl">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Conversation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {turns.length === 0 && <p className="text-muted-foreground">No transcript was saved for this check-in.</p>}
          {turns.map((t, i) => {
            const robot = t.speaker.toLowerCase() === 'robot';
            return (
              <div key={i} className={cn('flex flex-col', robot ? 'items-start' : 'items-end')}>
                {t.speaker && <span className="mb-0.5 px-1 text-xs text-muted-foreground">{t.speaker}</span>}
                <p className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-base', robot ? 'rounded-bl-sm bg-muted' : 'rounded-br-sm bg-primary text-primary-foreground')}>{t.text}</p>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <CheckInFormDialog record={l} open={editOpen} onOpenChange={setEditOpen} onSaved={run} />
      <ConfirmDelete
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        busy={deleting}
        title={`Delete "${l.Name}"?`}
        description="The conversation log disappears for every caregiver and it can't be undone."
        onConfirm={remove}
      />
    </div>
  );
}
