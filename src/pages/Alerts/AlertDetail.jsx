import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useProfile } from '@/hooks/useProfile';
import { useOwnerLayoutData } from '@/hooks/useOwnerLayoutData';
import { getTableAccess } from '@/services/userPermissions';
import { formatRelativeTime } from '@/utils/date';
import ApperIcon from '@/components/ApperIcon';
import { DetailSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDelete, EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import AlertFormDialog from './AlertFormDialog';
import { ALERT_STATUS_STYLES, ALERT_TYPE_ICONS, SEVERITY_STYLES, fmtDate, writeOk } from '@/lib/care';

export const route = { path: '/alerts/:id', layout: 'owner', access: 'authenticated' };

const FIELDS = ['Name', 'type_c', 'severity_c', 'status_c', 'alertTime_c', 'aiNote_c', 'handledBy_c', 'handledOn_c', 'elder_c'];

export default function AlertDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { displayName } = useOwnerLayoutData();
  const { canUpdate, canDelete } = getTableAccess(profile, 'alerts_c');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: alert, loading, error, run } = useFetch(
    () =>
      sdk
        .table('alerts_c')
        .select(FIELDS)
        .get(id)
        .then((r) => r.data),
    [id]
  );

  async function changeStatus(next) {
    setBusy(true);
    try {
      const res = await sdk.table('alerts_c').update({
        Id: alert.Id,
        status_c: next,
        handledBy_c: next === 'New' ? null : displayName,
        handledOn_c: next === 'New' ? null : new Date().toISOString(),
      });
      if (writeOk(res)) {
        toast.success(next === 'Resolved' ? 'Marked as resolved' : next === 'New' ? 'Alert reopened' : 'Acknowledged');
        run();
      }
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      const res = await sdk.table('alerts_c').remove(alert.Id);
      if (writeOk(res)) {
        toast.success('Alert deleted');
        navigate('/alerts');
      }
    } finally {
      setDeleting(false);
    }
  }

  const back = { to: '/alerts', label: 'Back to Alerts' };

  if (error) {
    return (
      <div>
        <PageHeader title="Alert" back={back} />
        <ErrorState message={error.message} onRetry={run} />
      </div>
    );
  }
  if (loading && alert === undefined) {
    return (
      <div>
        <PageHeader title="Alert" back={back} />
        <DetailSkeleton />
      </div>
    );
  }
  if (!alert) {
    return (
      <div>
        <PageHeader title="Alert" back={back} />
        <EmptyState icon="SearchX" title="We couldn't find that alert" description="It may have been deleted by another caregiver." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        back={back}
        title={alert.Name}
        description={`${alert.elder_c?.Name ?? 'Unknown'} · ${formatRelativeTime(alert.alertTime_c)}`}
        actions={
          <>
            {canUpdate && alert.status_c === 'New' && (
              <Button disabled={busy} onClick={() => changeStatus('Acknowledged')} className="min-h-11">
                <ApperIcon name={busy ? 'LoaderCircle' : 'Check'} size={16} className={busy ? 'animate-spin' : ''} />
                {busy ? 'Saving…' : 'Acknowledge'}
              </Button>
            )}
            {canUpdate && alert.status_c !== 'Resolved' && (
              <Button variant={alert.status_c === 'New' ? 'outline' : 'default'} disabled={busy} onClick={() => changeStatus('Resolved')} className="min-h-11">
                <ApperIcon name="CheckCheck" size={16} /> Mark resolved
              </Button>
            )}
            {canUpdate && alert.status_c === 'Resolved' && (
              <Button variant="outline" disabled={busy} onClick={() => changeStatus('New')} className="min-h-11">
                <ApperIcon name="RotateCcw" size={16} /> Reopen
              </Button>
            )}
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
              <ApperIcon name={ALERT_TYPE_ICONS[alert.type_c] ?? 'Bell'} size={20} /> What the robot noticed
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg leading-relaxed">{alert.aiNote_c || 'The robot did not add a note to this alert.'}</p>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className={ALERT_STATUS_STYLES[alert.status_c]}>{alert.status_c}</Badge>
              <Badge variant="outline" className={SEVERITY_STYLES[alert.severity_c]}>{alert.severity_c} severity</Badge>
              <Badge variant="outline">{alert.type_c}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-4 border-l-2 border-border pl-4">
              <li>
                <p className="font-medium">Raised by the robot</p>
                <p className="text-sm text-muted-foreground">{fmtDate(alert.alertTime_c)} · {formatRelativeTime(alert.alertTime_c)}</p>
              </li>
              {alert.handledBy_c ? (
                <li>
                  <p className="font-medium">
                    {alert.status_c === 'Resolved' ? 'Resolved' : 'Acknowledged'} by {alert.handledBy_c}
                  </p>
                  <p className="text-sm text-muted-foreground">{alert.handledOn_c ? formatRelativeTime(alert.handledOn_c) : '—'}</p>
                </li>
              ) : (
                <li>
                  <p className="font-medium text-destructive">Waiting for a caregiver</p>
                  <p className="text-sm text-muted-foreground">Nobody has acknowledged this yet.</p>
                </li>
              )}
            </ol>
          </CardContent>
        </Card>
      </div>

      <AlertFormDialog record={alert} open={editOpen} onOpenChange={setEditOpen} onSaved={run} />
      <ConfirmDelete
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        busy={deleting}
        title={`Delete "${alert.Name}"?`}
        description="This removes the alert for every caregiver. It can't be undone."
        onConfirm={remove}
      />
    </div>
  );
}
