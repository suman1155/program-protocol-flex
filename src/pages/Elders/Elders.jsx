import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useProfile } from '@/hooks/useProfile';
import { getTableAccess } from '@/services/userPermissions';
import { formatRelativeTime } from '@/utils/date';
import ApperIcon from '@/components/ApperIcon';
import { ListSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import OptionSelect from '@/components/care/OptionSelect';
import { ElderAvatar, EmptyState, ErrorState, PageHeader, Pager } from '@/components/care/CareParts';
import ElderFormDialog from './ElderFormDialog';
import { CONNECTIONS, CONNECTION_STYLES, unwrapRows } from '@/lib/care';

export const route = { path: '/elders', layout: 'owner', access: 'authenticated' };
export const nav = { icon: 'HeartHandshake', label: 'Elders', order: 60, profiles: null };

const { eq, and, contains } = window.ApperSDK.CoreSDK;

const FIELDS = ['Name', 'relation_c', 'deviceId_c', 'connection_c', 'lastSeen_c', 'dateOfBirth_c', 'notes_c'];
const PAGE_SIZE = 9;

export default function Elders() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canCreate } = getTableAccess(profile, 'elders_c');
  const [connection, setConnection] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [connection, debounced]);

  const { data, loading, error, run } = useFetch(() => {
    const f = [];
    if (connection !== 'all') f.push(eq('connection_c', connection));
    if (debounced) f.push(contains('Name', debounced));
    let q = sdk.table('elders_c').select(FIELDS);
    if (f.length) q = q.where(and(...f));
    return q
      .orderBy('Name')
      .page(page, PAGE_SIZE)
      .fetch()
      .then((r) => {
        unwrapRows(r);
        return { rows: r.data, total: r.total };
      });
  }, [connection, debounced, page]);

  const rows = data?.rows ?? [];
  const firstLoad = loading && data === undefined;

  return (
    <div>
      <PageHeader
        title="Elders"
        description="The people you look after, each linked to their robot."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <ApperIcon name="Plus" size={16} /> Link a robot
            </Button>
          )
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <OptionSelect value={connection} onChange={setConnection} options={[{ value: 'all', label: 'Online and offline' }, ...CONNECTIONS]} />
        <div className="relative">
          <ApperIcon name="Search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name…" aria-label="Search elders" className="pl-9" />
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={run} />
      ) : firstLoad ? (
        <ListSkeleton rows={3} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="HeartHandshake"
          title="No one linked yet"
          description="Link a robot to start receiving alerts and daily summaries for the person you care for."
          action={canCreate && <Button onClick={() => setCreateOpen(true)}>Link a robot</Button>}
        />
      ) : (
        <div aria-busy={loading} className={cn('transition-opacity', loading && 'pointer-events-none opacity-60')}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((e) => (
              <div
                key={e.Id}
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/elders/${e.Id}`)}
                onKeyDown={(ev) => {
                  if (ev.key === 'Enter') navigate(`/elders/${e.Id}`);
                }}
                className="flex cursor-pointer flex-col items-center gap-3 rounded-lg border border-border bg-card p-6 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring"
              >
                <ElderAvatar name={e.Name} size="lg" />
                <div>
                  <h3 className="font-heading text-xl font-bold">{e.Name}</h3>
                  <p className="text-sm text-muted-foreground">{e.relation_c || 'Family'}</p>
                </div>
                <Badge variant="outline" className={CONNECTION_STYLES[e.connection_c]}>
                  <ApperIcon name={e.connection_c === 'Online' ? 'Wifi' : 'WifiOff'} size={14} className="mr-1" />
                  {e.connection_c}
                </Badge>
                <p className="text-xs text-muted-foreground">
                  {e.deviceId_c} · seen {formatRelativeTime(e.lastSeen_c)}
                </p>
              </div>
            ))}
          </div>
          <Pager page={page} setPage={setPage} total={data?.total} size={PAGE_SIZE} />
        </div>
      )}

      <ElderFormDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={run} />
    </div>
  );
}
