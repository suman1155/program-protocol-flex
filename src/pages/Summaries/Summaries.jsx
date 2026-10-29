import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useProfile } from '@/hooks/useProfile';
import { getTableAccess } from '@/services/userPermissions';
import ApperIcon from '@/components/ApperIcon';
import { ListSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import OptionSelect from '@/components/care/OptionSelect';
import { EmptyState, ErrorState, PageHeader, Pager } from '@/components/care/CareParts';
import { ACTIVITY_LEVELS, ACTIVITY_STYLES, adherencePct, fmtDate, unwrapRows, useElders } from '@/lib/care';

export const route = { path: '/summaries', layout: 'owner', access: 'authenticated' };
export const nav = { icon: 'NotebookText', label: 'Summaries', order: 30, profiles: null };

const { eq, and, contains } = window.ApperSDK.CoreSDK;

const FIELDS = ['Name', 'elder_c', 'summaryDate_c', 'moodSummary_c', 'activityLevel_c', 'medsTaken_c', 'medsMissed_c', 'avgPulse_c', 'sleepHours_c'];
const PAGE_SIZE = 8;

export default function Summaries() {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { canCreate } = getTableAccess(profile, 'summaries_c');
  const { data: elders } = useElders();
  const [elder, setElder] = useState('all');
  const [activity, setActivity] = useState('all');
  const [sort, setSort] = useState('desc');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [elder, activity, sort, debounced]);

  const { data, loading, error, run } = useFetch(() => {
    const f = [];
    if (elder !== 'all') f.push(eq('elder_c', elder));
    if (activity !== 'all') f.push(eq('activityLevel_c', activity));
    if (debounced) f.push(contains('Name', debounced));
    let q = sdk.table('summaries_c').select(FIELDS);
    if (f.length) q = q.where(and(...f));
    q = sort === 'desc' ? q.orderByDesc('summaryDate_c') : q.orderBy('summaryDate_c');
    return q
      .page(page, PAGE_SIZE)
      .fetch()
      .then((r) => {
        unwrapRows(r);
        return { rows: r.data, total: r.total };
      });
  }, [elder, activity, sort, debounced, page]);

  const rows = data?.rows ?? [];
  const firstLoad = loading && data === undefined;

  return (
    <div>
      <PageHeader
        title="Daily summaries"
        description="A readable recap of each day: mood, medication, sleep and vitals."
        actions={
          canCreate && (
            <Button asChild>
              <Link to="/summaries/new">
                <ApperIcon name="Plus" size={16} /> Add summary
              </Link>
            </Button>
          )
        }
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <OptionSelect
          value={elder}
          onChange={setElder}
          options={[{ value: 'all', label: 'Everyone' }, ...(elders ?? []).map((e) => ({ value: e.Id, label: e.Name }))]}
        />
        <OptionSelect value={activity} onChange={setActivity} options={[{ value: 'all', label: 'Any activity' }, ...ACTIVITY_LEVELS]} />
        <OptionSelect
          value={sort}
          onChange={setSort}
          options={[
            { value: 'desc', label: 'Newest first' },
            { value: 'asc', label: 'Oldest first' },
          ]}
        />
        <div className="relative">
          <ApperIcon name="Search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search summaries…" aria-label="Search summaries" className="pl-9" />
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={run} />
      ) : firstLoad ? (
        <ListSkeleton rows={6} />
      ) : rows.length === 0 ? (
        <EmptyState icon="NotebookText" title="No summaries found" description="Daily summaries from the robot will collect here, one per day." />
      ) : (
        <div aria-busy={loading} className={cn('space-y-3 transition-opacity', loading && 'pointer-events-none opacity-60')}>
          {rows.map((s) => {
            const pct = adherencePct(s.medsTaken_c, s.medsMissed_c);
            return (
              <div
                key={s.Id}
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/summaries/${s.Id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/summaries/${s.Id}`);
                }}
                className="cursor-pointer rounded-lg border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-heading text-lg font-bold">{s.Name}</h3>
                  <Badge variant="outline" className={ACTIVITY_STYLES[s.activityLevel_c]}>{s.activityLevel_c}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {s.elder_c?.Name ?? 'Unknown'} · {fmtDate(s.summaryDate_c)} · {s.moodSummary_c || 'No mood noted'}
                </p>
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  <span className={cn('flex items-center gap-1.5', s.medsMissed_c > 0 && 'font-medium text-destructive')}>
                    <ApperIcon name="Pill" size={14} /> {pct}% medication
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ApperIcon name="BedDouble" size={14} /> {s.sleepHours_c ?? '—'} h sleep
                  </span>
                  <span className="flex items-center gap-1.5">
                    <ApperIcon name="HeartPulse" size={14} /> {s.avgPulse_c ?? '—'} bpm
                  </span>
                </div>
              </div>
            );
          })}
          <Pager page={page} setPage={setPage} total={data?.total} size={PAGE_SIZE} />
        </div>
      )}
    </div>
  );
}
