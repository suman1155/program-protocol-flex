import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
import { ConfirmDelete, ElderAvatar, EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import ElderFormDialog from './ElderFormDialog';
import { CONNECTION_STYLES, fmtDate, writeOk } from '@/lib/care';

export const route = { path: '/elders/:id', layout: 'owner', access: 'authenticated' };

const FIELDS = ['Name', 'relation_c', 'deviceId_c', 'connection_c', 'lastSeen_c', 'dateOfBirth_c', 'notes_c'];

const SHORTCUTS = [
  { to: '/alerts', icon: 'Siren', label: 'Alerts' },
  { to: '/summaries', icon: 'NotebookText', label: 'Daily summaries' },
  { to: '/reminders', icon: 'BellRing', label: 'Reminders' },
  { to: '/checkins', icon: 'MessageCircleHeart', label: 'Check-ins' },
];

export default function ElderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canUpdate, canDelete } = getTableAccess(profile, 'elders_c');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data: e, loading, error, run } = useFetch(
    () =>
      sdk
        .table('elders_c')
        .select(FIELDS)
        .get(id)
        .then((r) => r.data),
    [id]
  );

  async function remove() {
    setDeleting(true);
    try {
      const res = await sdk.table('elders_c').remove(e.Id);
      if (writeOk(res)) {
        toast.success('Profile removed');
        navigate('/elders');
      }
    } finally {
      setDeleting(false);
    }
  }

  const back = { to: '/elders', label: 'Back to Elders' };

  if (error) {
    return (
      <div>
        <PageHeader title="Elder" back={back} />
        <ErrorState message={error.message} onRetry={run} />
      </div>
    );
  }
  if (loading && e === undefined) {
    return (
      <div>
        <PageHeader title="Elder" back={back} />
        <DetailSkeleton />
      </div>
    );
  }
  if (!e) {
    return (
      <div>
        <PageHeader title="Elder" back={back} />
        <EmptyState icon="SearchX" title="We couldn't find that profile" description="It may have been removed by the primary caregiver." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        back={back}
        title={e.Name}
        description={e.relation_c ? `Your ${e.relation_c.toLowerCase()}` : undefined}
        actions={
          <>
            {canUpdate && (
              <Button variant="outline" onClick={() => setEditOpen(true)} className="min-h-11">
                <ApperIcon name="Pencil" size={16} /> Edit
              </Button>
            )}
            {canDelete && (
              <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="min-h-11 text-destructive hover:bg-destructive/10 hover:text-destructive">
                <ApperIcon name="Trash2" size={16} /> Remove
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <ElderAvatar name={e.Name} size="lg" />
            <Badge variant="outline" className={CONNECTION_STYLES[e.connection_c]}>
              <ApperIcon name={e.connection_c === 'Online' ? 'Wifi' : 'WifiOff'} size={14} className="mr-1" />
              Robot {e.connection_c?.toLowerCase()}
            </Badge>
            <p className="text-sm text-muted-foreground">Last seen {formatRelativeTime(e.lastSeen_c)}</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-xl">Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Robot device ID</dt>
                <dd className="font-medium">{e.deviceId_c}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Date of birth</dt>
                <dd className="font-medium">{fmtDate(e.dateOfBirth_c)}</dd>
              </div>
            </dl>
            <div>
              <p className="text-sm text-muted-foreground">Care notes</p>
              <p className="mt-1 text-lg leading-relaxed">{e.notes_c || 'No care notes yet.'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SHORTCUTS.map((s) => (
          <Link key={s.to} to={s.to} className="flex min-h-14 items-center gap-3 rounded-lg border border-border bg-card px-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <ApperIcon name={s.icon} size={20} className="text-primary" />
            <span className="font-medium">{s.label}</span>
          </Link>
        ))}
      </div>

      <ElderFormDialog record={e} open={editOpen} onOpenChange={setEditOpen} onSaved={run} />
      <ConfirmDelete
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        busy={deleting}
        title={`Remove ${e.Name}?`}
        description="Their profile is removed for every caregiver. Existing alerts and summaries stay on file but lose their link."
        onConfirm={remove}
      />
    </div>
  );
}
