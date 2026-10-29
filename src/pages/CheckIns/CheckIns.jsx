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
import { EmptyState, ErrorState, PageHeader, Pager } from '@/components/care/CareParts';
import CheckInFormDialog from './CheckInFormDialog';
import { MOODS, MOOD_ICONS, MOOD_STYLES, unwrapRows, useElders } from '@/lib/care';

export const route = { path: '/checkins', layout: 'owner', access: 'authenticated' };
export const nav = { icon: 'MessageCircleHeart', label: 'Check-ins', order: 50, profiles: null };

const { eq, and, contains, relativeMatch } = window.ApperSDK.CoreSDK;

const FIELDS = ['Name', 'elder_c', 'loggedAt_c', 'mood_c', 'transcript_c'];
const PAGE_SIZE = 10;

export default function CheckIns() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canCreate } = getTableAccess(profile, 'logs_c');
  const { data: elders } = useElders();
  const [mood, setMood] = useState('all');
  const [elder, setElder] = useState('all');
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
  }, [mood, elder, debounced]);

  const { data, loading, error, run } = useFetch(() => {
    const f = [];
    if (mood !== 'all') f.push(eq('mood_c', mood));
    if (elder !== 'all') f.push(eq('elder_c', elder));
    if (debounced) f.push(contains('Name', debounced));
    let q = sdk.table('logs_c').select(FIELDS);
    if (f.length) q = q.where(and(...f));
    return q
      .orderByDesc('loggedAt_c')
      .page(page, PAGE_SIZE)
      .fetch()
      .then((r) => {
        unwrapRows(r);
        return { rows: r.data, total: r.total };
      });
  }, [mood, elder, debounced, page]);

  const { data: distressed } = useFetch(async () => {
    const conditions = [eq('mood_c', 'Distressed'), relativeMatch('loggedAt_c', 'last 7 day')];
    if (elder !== 'all') conditions.push(eq('elder_c', elder));
    const res = await sdk
      .table('logs_c')
      .select([{ field: 'Id' }])
      .aggregate([{ id: 'distressed', fields: [{ field: 'Id', fn: 'Count', alias: 'count' }], where: and(...conditions) }])
      .limit(1)
      .fetch();
    if (!res.success) throw new Error(res.message);
    const b = res.aggregators?.find((a) => a.id === 'distressed');
    return b?.data?.count ?? b?.count ?? b?.value ?? 0;
  }, [elder]);

  const rows = data?.rows ?? [];
  const firstLoad = loading && data === undefined;

  return (
    <div>
      <PageHeader
        title="Check-ins"
        description="Conversations with the robot, flagged by mood so patterns are easy to spot."
        actions={
          canCreate && (
            <Button onClick={() => setCreateOpen(true)}>
              <ApperIcon name="Plus" size={16} /> Add check-in
            </Button>
          )
        }
      />

      {(distressed ?? 0) >= 2 && (
        <div className="mb-4 flex items-start gap-3 rounded-lg border border-warning-border bg-warning-muted p-4">
          <ApperIcon name="HeartHandshake" size={20} className="mt-0.5 shrink-0" />
          <p>
            <span className="font-medium">{distressed} distressed check-ins in the past 7 days.</span> A short phone call today could help.
          </p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by mood">
        {['all', ...MOODS].map((m) => (
          <Button key={m} size="sm" variant={mood === m ? 'default' : 'outline'} onClick={() => setMood(m)} className="min-h-10">
            {m === 'all' ? 'All moods' : m}
          </Button>
        ))}
      </div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <OptionSelect value={elder} onChange={setElder} options={[{ value: 'all', label: 'Everyone' }, ...(elders ?? []).map((e) => ({ value: e.Id, label: e.Name }))]} />
        <div className="relative">
          <ApperIcon name="Search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search check-ins…" aria-label="Search check-ins" className="pl-9" />
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={run} />
      ) : firstLoad ? (
        <ListSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState icon="MessageCircleHeart" title="No check-ins found" description="Conversations the robot has will be logged here with a mood flag." />
      ) : (
        <div aria-busy={loading} className={cn('space-y-3 transition-opacity', loading && 'pointer-events-none opacity-60')}>
          {rows.map((l) => (
            <div
              key={l.Id}
              role="link"
              tabIndex={0}
              onClick={() => navigate(`/checkins/${l.Id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/checkins/${l.Id}`);
              }}
              className="cursor-pointer rounded-lg border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading text-lg font-bold">{l.Name}</h3>
                <Badge variant="outline" className={MOOD_STYLES[l.mood_c]}>
                  <ApperIcon name={MOOD_ICONS[l.mood_c] ?? 'Meh'} size={14} className="mr-1" />
                  {l.mood_c}
                </Badge>
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {l.elder_c?.Name ?? 'Unknown'} · {formatRelativeTime(l.loggedAt_c)}
              </p>
              {l.transcript_c && <p className="mt-2 line-clamp-2 text-sm">{l.transcript_c.replace(/\n/g, ' ')}</p>}
            </div>
          ))}
          <Pager page={page} setPage={setPage} total={data?.total} size={PAGE_SIZE} />
        </div>
      )}

      <CheckInFormDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={run} />
    </div>
  );
}
