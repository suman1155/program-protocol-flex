import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useProfile } from '@/hooks/useProfile';
import { useOwnerLayoutData } from '@/hooks/useOwnerLayoutData';
import { getTableAccess } from '@/services/userPermissions';
import { formatRelativeTime } from '@/utils/date';
import ApperIcon from '@/components/ApperIcon';
import { ListSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import OptionSelect from '@/components/care/OptionSelect';
import { EmptyState, ErrorState, PageHeader, Pager } from '@/components/care/CareParts';
import AlertFormDialog from './AlertFormDialog';
import {
  ALERT_STATUSES,
  ALERT_STATUS_STYLES,
  ALERT_TYPES,
  ALERT_TYPE_ICONS,
  SEVERITY_STYLES,
  unwrapRows,
  writeOk,
} from '@/lib/care';

export const route = { path: '/alerts', layout: 'owner', access: 'authenticated' };
export const nav = { icon: 'Siren', label: 'Alerts', order: 20, profiles: null };

const { eq, and, contains } = window.ApperSDK.CoreSDK;

const FIELDS = ['Name', 'type_c', 'severity_c', 'status_c', 'alertTime_c', 'aiNote_c', 'handledBy_c', 'elder_c'];
const PAGE_SIZE = 10;

export default function Alerts() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { displayName } = useOwnerLayoutData();
  const { canCreate } = getTableAccess(profile, 'alerts_c');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [status, type, debounced]);

  const { data, loading, error, run } = useFetch(() => {
    const f = [];
    if (status !== 'all') f.push(eq('status_c', status));
    if (type !== 'all') f.push(eq('type_c', type));
    if (debounced) f.push(contains('Name', debounced));
    let q = sdk.table('alerts_c').select(FIELDS);
    if (f.length) q = q.where(and(...f));
    return q
      .orderByDesc('alertTime_c')
      .page(page, PAGE_SIZE)
      .fetch()
      .then((r) => {
        unwrapRows(r);
        return { rows: r.data, total: r.total };
      });
  }, [status, type, debounced, page]);

  const rows = data?.rows ?? [];
  const firstLoad = loading && data === undefined;

  async function acknowledge(record) {
    setBusyId(record.Id);
    try {
      const res = await sdk.table('alerts_c').update({
        Id: record.Id,
        status_c: 'Acknowledged',
        handledBy_c: displayName,
        handledOn_c: new Date().toISOString(),
      });
      if (writeOk(res)) {
        toast.success('Acknowledged — everyone linked to this profile can see you are on it');
        run();
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Alerts"
        description="Falls, unusual readings and emergency presses from the robot, newest first."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <ApperIcon name="Plus" size={16} /> Simulate robot alert
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {['all', ...ALERT_STATUSES].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={status === s ? 'default' : 'outline'}
              onClick={() => setStatus(s)}
              className="min-h-10"
            >
              {s === 'all' ? 'All' : s}
            </Button>
          ))}
        </div>
        <div className="flex flex-1 flex-col gap-3 sm:flex-row md:justify-end">
          <OptionSelect
            value={type}
            onChange={setType}
            options={[{ value: 'all', label: 'All types' }, ...ALERT_TYPES]}
            className="sm:w-48"
          />
          <div className="relative sm:w-64">
            <ApperIcon name="Search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search alerts…"
              aria-label="Search alerts"
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={run} />
      ) : firstLoad ? (
        <ListSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="ShieldCheck"
          title="No alerts match"
          description="Nothing needs attention with these filters. When the robot notices something, it will appear here."
        />
      ) : (
        <div aria-busy={loading} className={cn('space-y-3 transition-opacity', loading && 'pointer-events-none opacity-60')}>
          {rows.map((a) => (
            <div
              key={a.Id}
              role="link"
              tabIndex={0}
              onClick={() => navigate(`/alerts/${a.Id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/alerts/${a.Id}`);
              }}
              className={cn(
                'flex cursor-pointer flex-col gap-3 rounded-lg border border-border border-l-4 bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring sm:flex-row sm:items-center',
                a.severity_c === 'High' ? 'border-l-destructive' : 'border-l-warning'
              )}
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                <ApperIcon name={ALERT_TYPE_ICONS[a.type_c] ?? 'Bell'} size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-bold">{a.Name}</h3>
                  <Badge variant="outline" className={ALERT_STATUS_STYLES[a.status_c]}>{a.status_c}</Badge>
                  <Badge variant="outline" className={SEVERITY_STYLES[a.severity_c]}>{a.severity_c}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {a.elder_c?.Name ?? 'Unknown'} · {a.type_c} · {formatRelativeTime(a.alertTime_c)}
                  {a.handledBy_c ? ` · handled by ${a.handledBy_c}` : ''}
                </p>
                {a.aiNote_c && <p className="mt-1 line-clamp-2 text-sm">{a.aiNote_c}</p>}
              </div>
              {a.status_c === 'New' && (
                <Button
                  disabled={busyId === a.Id}
                  onClick={(e) => {
                    e.stopPropagation();
                    acknowledge(a);
                  }}
                  className="min-h-11 sm:ml-auto"
                >
                  {busyId === a.Id ? (
                    <>
                      <ApperIcon name="LoaderCircle" size={16} className="animate-spin" /> Acknowledging…
                    </>
                  ) : (
                    <>
                      <ApperIcon name="Check" size={16} /> Acknowledge
                    </>
                  )}
                </Button>
              )}
            </div>
          ))}
          <Pager page={page} setPage={setPage} total={data?.total} size={PAGE_SIZE} />
        </div>
      )}

      <AlertFormDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={run} />
    </div>
  );
}
