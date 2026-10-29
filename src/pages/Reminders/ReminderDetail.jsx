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
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import ReminderFormDialog from './ReminderFormDialog';
import { REMINDER_ICONS, REMINDER_TYPE_STYLES, fmtDate, writeOk } from '@/lib/care';

export const route = { path: '/reminders/:id', layout: 'owner', access: 'authenticated' };

const FIELDS = ['Name', 'elder_c', 'type_c', 'repeat_c', 'remindAt_c', 'spokenMessage_c', 'active_c'];

export default function ReminderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canUpdate, canDelete } = getTableAccess(profile, 'reminders_c');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: r, setData, loading, error, run } = useFetch(
    () =>
      sdk
        .table('reminders_c')
        .select(FIELDS)
        .get(id)
        .then((res) => res.data),
    [id]
  );

  async function toggle(next) {
    setData((d) => ({ ...d, active_c: next }));
    const res = await sdk.table('reminders_c').update({ Id: r.Id, active_c: next });
    if (!writeOk(res)) {
      setData((d) => ({ ...d, active_c: !next }));
      toast.error('Could not change that reminder. It was put back.');
      return;
    }
    toast.success(next ? 'Reminder is on' : 'Reminder paused');
  }

  async function remove() {
    setDeleting(true);
    try {
      const res = await sdk.table('reminders_c').remove(r.Id);
      if (writeOk(res)) {
        toast.success('Reminder deleted');
        navigate('/reminders');
      }
    } finally {
      setDeleting(false);
    }
  }

  const back = { to: '/reminders', label: 'Back to Reminders' };

  if (error) {
    return (
      <div>
        <PageHeader title="Reminder" back={back} />
        <ErrorState message={error.message} onRetry={run} />
      </div>
    );
  }
  if (loading && r === undefined) {
    return (
      <div>
        <PageHeader title="Reminder" back={back} />
        <DetailSkeleton />
      </div>
    );
  }
  if (!r) {
    return (
      <div>
        <PageHeader title="Reminder" back={back} />
        <EmptyState icon="SearchX" title="We couldn't find that reminder" description="It may have been deleted by another caregiver." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        back={back}
        title={r.Name}
        description={`For ${r.elder_c?.Name ?? 'Unknown'}`}
        actions={
          <>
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

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-xl">
              <ApperIcon name="MessageSquareQuote" size={20} /> What the robot says
            </CardTitle>
          </CardHeader>
          <CardContent>
            <blockquote className="border-l-4 border-highlight pl-4 font-heading text-xl leading-relaxed">
              {r.spokenMessage_c || 'No spoken message yet. The robot will use a plain default.'}
            </blockquote>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <ApperIcon name={REMINDER_ICONS[r.type_c] ?? 'Bell'} size={18} className="text-primary" />
              <Badge variant="outline" className={REMINDER_TYPE_STYLES[r.type_c]}>{r.type_c}</Badge>
            </div>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Repeats</dt>
                <dd className="font-medium">{r.repeat_c}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Next reminder</dt>
                <dd className="text-right font-medium">{fmtDate(r.remindAt_c)} ({formatRelativeTime(r.remindAt_c)})</dd>
              </div>
            </dl>
            <div className="flex min-h-11 items-center justify-between rounded-md border border-border px-3">
              <label htmlFor="detail-active" className="text-sm font-medium">{r.active_c ? 'Active' : 'Paused'}</label>
              <Switch id="detail-active" checked={Boolean(r.active_c)} disabled={!canUpdate} onCheckedChange={toggle} />
            </div>
          </CardContent>
        </Card>
      </div>

      <ReminderFormDialog record={r} open={editOpen} onOpenChange={setEditOpen} onSaved={run} />
      <ConfirmDelete
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        busy={deleting}
        title={`Delete "${r.Name}"?`}
        description="The robot will stop saying this reminder. It can't be undone."
        onConfirm={remove}
      />
    </div>
  );
}
