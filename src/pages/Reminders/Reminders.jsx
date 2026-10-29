import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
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
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import OptionSelect from '@/components/care/OptionSelect';
import { EmptyState, ErrorState, PageHeader, Pager } from '@/components/care/CareParts';
import ReminderFormDialog from './ReminderFormDialog';
import { REMINDER_ICONS, REMINDER_TYPES, REMINDER_TYPE_STYLES, fmtDate, unwrapRows, useElders, writeOk } from '@/lib/care';

export const route = { path: '/reminders', layout: 'owner', access: 'authenticated' };
export const nav = { icon: 'BellRing', label: 'Reminders', order: 40, profiles: null };

const { eq, and, contains } = window.ApperSDK.CoreSDK;

const FIELDS = ['Name', 'elder_c', 'type_c', 'repeat_c', 'remindAt_c', 'spokenMessage_c', 'active_c'];
const PAGE_SIZE = 10;

export default function Reminders() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canCreate, canUpdate } = getTableAccess(profile, 'reminders_c');
  const { data: elders } = useElders();
  const [type, setType] = useState('all');
  const [elder, setElder] = useState('all');
  const [state, setState] = useState('all');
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
  }, [type, elder, state, debounced]);

  const { data, setData, loading, error, run } = useFetch(() => {
    const f = [];
    if (type !== 'all') f.push(eq('type_c', type));
    if (elder !== 'all') f.push(eq('elder_c', elder));
    if (state !== 'all') f.push(eq('active_c', state === 'active'));
    if (debounced) f.push(contains('Name', debounced));
    let q = sdk.table('reminders_c').select(FIELDS);
    if (f.length) q = q.where(and(...f));
    return q
      .orderBy('remindAt_c')
      .page(page, PAGE_SIZE)
      .fetch()
      .then((r) => {
        unwrapRows(r);
        return { rows: r.data, total: r.total };
      });
  }, [type, elder, state, debounced, page]);

  const rows = data?.rows ?? [];
  const firstLoad = loading && data === undefined;

  async function toggle(record, next) {
    setData((d) => ({ ...d, rows: d.rows.map((r) => (r.Id === record.Id ? { ...r, active_c: next } : r)) }));
    const res = await sdk.table('reminders_c').update({ Id: record.Id, active_c: next });
    if (!writeOk(res)) {
      setData((d) => ({ ...d, rows: d.rows.map((r) => (r.Id === record.Id ? { ...r, active_c: !next } : r)) }));
      toast.error('Could not change that reminder. It was put back.');
      return;
    }
    toast.success(next ? 'Reminder is on' : 'Reminder paused');
  }

  return (
    <div>
      <PageHeader
        title="Reminders"
        description="Medication, routines and appointments the robot says aloud, in a warm voice."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <ApperIcon name="Plus" size={16} /> New reminder
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        {['all', ...REMINDER_TYPES].map((t) => (
          <Button key={t} size="sm" variant={type === t ? 'default' : 'outline'} onClick={() => setType(t)} className="min-h-10">
            {t === 'all' ? 'All' : t}
          </Button>
        ))}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <OptionSelect value={elder} onChange={setElder} options={[{ value: 'all', label: 'Everyone' }, ...(elders ?? []).map((e) => ({ value: e.Id, label: e.Name }))]} />
        <OptionSelect
          value={state}
          onChange={setState}
          options={[
            { value: 'all', label: 'Active and paused' },
            { value: 'active', label: 'Active only' },
            { value: 'paused', label: 'Paused only' },
          ]}
        />
        <div className="relative">
          <ApperIcon name="Search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reminders…" aria-label="Search reminders" className="pl-9" />
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={run} />
      ) : firstLoad ? (
        <ListSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="BellRing"
          title="No reminders here yet"
          description="Add a medication or routine and the robot will say it at the right time."
          action={canCreate && <Button onClick={() => setCreateOpen(true)}>New reminder</Button>}
        />
      ) : (
        <div aria-busy={loading} className={cn('space-y-3 transition-opacity', loading && 'pointer-events-none opacity-60')}>
          {rows.map((r) => (
            <div
              key={r.Id}
              role="link"
              tabIndex={0}
              onClick={() => navigate(`/reminders/${r.Id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/reminders/${r.Id}`);
              }}
              className={cn(
                'flex cursor-pointer items-center gap-4 rounded-lg border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring',
                !r.active_c && 'opacity-70'
              )}
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ApperIcon name={REMINDER_ICONS[r.type_c] ?? 'Bell'} size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-bold">{r.Name}</h3>
                  <Badge variant="outline" className={REMINDER_TYPE_STYLES[r.type_c]}>{r.type_c}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {r.elder_c?.Name ?? 'Unknown'} · {r.repeat_c === 'Once' ? 'Once' : `Repeats ${r.repeat_c?.toLowerCase()}`} · next {fmtDate(r.remindAt_c)} ({formatRelativeTime(r.remindAt_c)})
                </p>
              </div>
              <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="flex items-center">
                <Switch checked={Boolean(r.active_c)} disabled={!canUpdate} onCheckedChange={(v) => toggle(r, v)} aria-label={`${r.Name} active`} />
              </div>
            </div>
          ))}
          <Pager page={page} setPage={setPage} total={data?.total} size={PAGE_SIZE} />
        </div>
      )}

      <ReminderFormDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={run} />
    </div>
  );
}
