import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { useOwnerLayoutData } from '@/hooks/useOwnerLayoutData';
import { formatRelativeTime } from '@/utils/date';
import ApperIcon from '@/components/ApperIcon';
import { StatsSkeleton } from '@/components/PageSkeleton';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OptionSelect from '@/components/care/OptionSelect';
import { ElderAvatar, EmptyState, ErrorState, PageHeader } from '@/components/care/CareParts';
import {
  ACTIVITY_STYLES,
  CONNECTION_STYLES,
  MOOD_ICONS,
  MOOD_STYLES,
  REMINDER_ICONS,
  adherencePct,
  fmtDate,
  unwrapRows,
  useElders,
  writeOk,
} from '@/lib/care';

export const route = { path: '/', layout: 'owner', access: 'authenticated' };
export const nav = { icon: 'LayoutDashboard', label: 'Dashboard', order: 10, profiles: null };

const { eq, and, relativeMatch } = window.ApperSDK.CoreSDK;

const METRICS = {
  sleep: { label: 'Sleep (hours)', key: 'sleep', color: 'var(--chart-1)', domain: [0, 10] },
  pulse: { label: 'Average pulse (bpm)', key: 'pulse', color: 'var(--chart-4)', domain: [60, 100] },
  adherence: { label: 'Medication taken (%)', key: 'adherence', color: 'var(--chart-2)', domain: [0, 100] },
};

function Stat({ icon, label, children, hint }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-3 p-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ApperIcon name={icon} size={20} />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <div className="mt-0.5 font-heading text-2xl font-bold">{children}</div>
          {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const { displayName } = useOwnerLayoutData();
  const { data: elders, loading: eldersLoading, error: eldersError, run: refetchElders } = useElders();
  const [pickedId, setPickedId] = useState(null);
  const [metric, setMetric] = useState('sleep');
  const [acking, setAcking] = useState(false);

  const elder = (elders ?? []).find((e) => e.Id === pickedId) ?? (elders ?? [])[0] ?? null;
  const activeId = elder?.Id ?? null;

  const { data: openAlert, run: refetchAlert } = useFetch(() => {
    if (!activeId) return Promise.resolve(null);
    return sdk
      .table('alerts_c')
      .select(['Name', 'type_c', 'severity_c', 'status_c', 'alertTime_c', 'aiNote_c'])
      .where(and(eq('elder_c', activeId), eq('status_c', 'New')))
      .orderByDesc('alertTime_c')
      .limit(1)
      .fetch()
      .then((r) => unwrapRows(r)[0] ?? null);
  }, [activeId]);

  const { data: counts, run: refetchCounts } = useFetch(async () => {
    if (!activeId) return { fresh: 0, week: 0 };
    const res = await sdk
      .table('alerts_c')
      .select([{ field: 'Id' }])
      .aggregate([
        { id: 'fresh', fields: [{ field: 'Id', fn: 'Count', alias: 'count' }], where: and(eq('elder_c', activeId), eq('status_c', 'New')) },
        { id: 'week', fields: [{ field: 'Id', fn: 'Count', alias: 'count' }], where: and(eq('elder_c', activeId), relativeMatch('alertTime_c', 'last 7 day')) },
      ])
      .limit(1)
      .fetch();
    if (!res.success) throw new Error(res.message);
    const agg = (id) => {
      const b = res.aggregators?.find((a) => a.id === id);
      return b?.data?.count ?? b?.count ?? b?.value ?? 0;
    };
    return { fresh: agg('fresh'), week: agg('week') };
  }, [activeId]);

  const { data: summaries, loading: summariesLoading, error: summariesError, run: refetchSummaries } = useFetch(() => {
    if (!activeId) return Promise.resolve([]);
    return sdk
      .table('summaries_c')
      .select(['Name', 'summaryDate_c', 'moodSummary_c', 'activityLevel_c', 'medsTaken_c', 'medsMissed_c', 'avgPulse_c', 'sleepHours_c', 'fullSummary_c'])
      .where(eq('elder_c', activeId))
      .orderByDesc('summaryDate_c')
      .limit(7)
      .fetch()
      .then(unwrapRows);
  }, [activeId]);

  const { data: reminders } = useFetch(() => {
    if (!activeId) return Promise.resolve([]);
    return sdk
      .table('reminders_c')
      .select(['Name', 'type_c', 'repeat_c', 'remindAt_c'])
      .where(and(eq('elder_c', activeId), eq('active_c', true)))
      .orderBy('remindAt_c')
      .limit(4)
      .fetch()
      .then(unwrapRows);
  }, [activeId]);

  const { data: logs } = useFetch(() => {
    if (!activeId) return Promise.resolve([]);
    return sdk
      .table('logs_c')
      .select(['Name', 'mood_c', 'loggedAt_c', 'transcript_c'])
      .where(eq('elder_c', activeId))
      .orderByDesc('loggedAt_c')
      .limit(4)
      .fetch()
      .then(unwrapRows);
  }, [activeId]);

  async function acknowledge() {
    setAcking(true);
    try {
      const res = await sdk.table('alerts_c').update({
        Id: openAlert.Id,
        status_c: 'Acknowledged',
        handledBy_c: displayName,
        handledOn_c: new Date().toISOString(),
      });
      if (writeOk(res)) {
        toast.success('Acknowledged — everyone linked to this profile can see you are on it');
        refetchAlert();
        refetchCounts();
      }
    } finally {
      setAcking(false);
    }
  }

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = (displayName || '').split(' ')[0];

  if (eldersError) {
    return (
      <div>
        <PageHeader title="Dashboard" />
        <ErrorState message={eldersError.message} onRetry={refetchElders} />
      </div>
    );
  }
  if (eldersLoading && elders === undefined) {
    return (
      <div className="space-y-6">
        <PageHeader title={firstName ? `${greeting}, ${firstName}` : greeting} />
        <Skeleton className="h-24 w-full" />
        <StatsSkeleton count={4} />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }
  if (!elder) {
    return (
      <div>
        <PageHeader title={firstName ? `${greeting}, ${firstName}` : greeting} />
        <EmptyState
          icon="HeartHandshake"
          title="Link your first robot"
          description="Add the person you care for and the robot's device ID to start seeing alerts and daily summaries here."
          action={
            <Button asChild>
              <Link to="/elders">Add an elder</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const latest = (summaries ?? [])[0] ?? null;
  const chartData = [...(summaries ?? [])]
    .reverse()
    .map((s) => ({
      day: fmtDate(s.summaryDate_c),
      sleep: s.sleepHours_c,
      pulse: s.avgPulse_c,
      adherence: adherencePct(s.medsTaken_c, s.medsMissed_c),
    }));
  const m = METRICS[metric];

  return (
    <div className="space-y-6">
      <PageHeader
        title={firstName ? `${greeting}, ${firstName}` : greeting}
        description={`Here is how ${elder.Name} is doing right now.`}
        actions={
          (elders ?? []).length > 1 && (
            <OptionSelect
              value={elder.Id}
              onChange={setPickedId}
              options={(elders ?? []).map((e) => ({ value: e.Id, label: e.Name }))}
              className="min-h-11 w-56"
            />
          )
        }
      />

      {openAlert ? (
        <div role="alert" className="flex flex-col gap-4 rounded-lg border border-destructive/40 bg-destructive/5 p-5 sm:flex-row sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
            <ApperIcon name="Siren" size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-destructive">Needs attention · {formatRelativeTime(openAlert.alertTime_c)}</p>
            <h2 className="font-heading text-xl font-bold">{openAlert.Name}</h2>
            {openAlert.aiNote_c && <p className="mt-1 text-sm">{openAlert.aiNote_c}</p>}
          </div>
          <div className="flex gap-2">
            <Button onClick={acknowledge} disabled={acking} className="min-h-11">
              <ApperIcon name={acking ? 'LoaderCircle' : 'Check'} size={16} className={acking ? 'animate-spin' : ''} />
              {acking ? 'Saving…' : 'Acknowledge'}
            </Button>
            <Button variant="outline" asChild className="min-h-11">
              <Link to={`/alerts/${openAlert.Id}`}>Details</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-lg border border-success-border bg-success-muted p-4 text-success">
          <ApperIcon name="ShieldCheck" size={22} />
          <p className="font-medium">All clear. No unacknowledged alerts for {elder.Name}.</p>
        </div>
      )}

      <Card>
        <CardContent className="flex flex-wrap items-center gap-4 p-5">
          <ElderAvatar name={elder.Name} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="font-heading text-2xl font-bold">{elder.Name}</h2>
            <p className="text-muted-foreground">
              {elder.relation_c ? `${elder.relation_c} · ` : ''}Robot {elder.deviceId_c}
            </p>
          </div>
          <div className="text-right">
            <Badge variant="outline" className={CONNECTION_STYLES[elder.connection_c]}>
              <ApperIcon name={elder.connection_c === 'Online' ? 'Wifi' : 'WifiOff'} size={14} className="mr-1" />
              {elder.connection_c}
            </Badge>
            <p className="mt-1 text-sm text-muted-foreground">Last seen {formatRelativeTime(elder.lastSeen_c)}</p>
          </div>
        </CardContent>
      </Card>

      {summariesLoading && summaries === undefined ? (
        <StatsSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat icon="Siren" label="Open alerts" hint={`${counts?.week ?? 0} in the last 7 days`}>
            {counts?.fresh ?? 0}
          </Stat>
          <Stat icon={latest ? MOOD_ICONS[latest.moodSummary_c ? 'Neutral' : 'Neutral'] : 'Smile'} label="Mood" hint={latest ? fmtDate(latest.summaryDate_c) : undefined}>
            <span className="text-lg leading-tight">{latest?.moodSummary_c ?? 'No summary yet'}</span>
          </Stat>
          <Stat icon="Footprints" label="Activity">
            {latest ? (
              <Badge variant="outline" className={ACTIVITY_STYLES[latest.activityLevel_c]}>{latest.activityLevel_c}</Badge>
            ) : (
              '—'
            )}
          </Stat>
          <Stat icon="Pill" label="Medication taken" hint={latest ? `${latest.medsTaken_c} taken · ${latest.medsMissed_c} missed` : undefined}>
            {latest ? `${adherencePct(latest.medsTaken_c, latest.medsMissed_c)}%` : '—'}
          </Stat>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <CardTitle className="font-heading text-xl">The past week</CardTitle>
          <Tabs value={metric} onValueChange={setMetric}>
            <TabsList>
              <TabsTrigger value="sleep">Sleep</TabsTrigger>
              <TabsTrigger value="pulse">Pulse</TabsTrigger>
              <TabsTrigger value="adherence">Medication</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          {summariesError ? (
            <ErrorState message={summariesError.message} onRetry={refetchSummaries} />
          ) : summariesLoading && summaries === undefined ? (
            <Skeleton className="h-56 w-full" />
          ) : chartData.length === 0 ? (
            <EmptyState icon="LineChart" title="No summaries yet" description="Once the robot sends its first daily summary, trends will show up here." />
          ) : (
            <div>
              <p className="mb-2 text-sm text-muted-foreground">{m.label}</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="day" tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} stroke="var(--border)" />
                    <YAxis domain={m.domain} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} stroke="var(--border)" />
                    <Tooltip contentStyle={{ background: 'var(--popover)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--popover-foreground)' }} />
                    <Line type="monotone" dataKey={m.key} stroke={m.color} strokeWidth={3} dot={{ r: 4, fill: m.color }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {latest?.fullSummary_c && (
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-xl">Latest summary · {fmtDate(latest.summaryDate_c)}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-lg leading-relaxed">{latest.fullSummary_c}</p>
            <Button variant="link" asChild className="h-auto p-0">
              <Link to={`/summaries/${latest.Id}`}>Read the full day</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-heading text-xl">Coming up</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/reminders">All reminders</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-1">
            {(reminders ?? []).length === 0 && <p className="text-muted-foreground">No active reminders. Add one and the robot will say it aloud.</p>}
            {(reminders ?? []).map((r) => (
              <Link key={r.Id} to={`/reminders/${r.Id}`} className="flex min-h-12 items-center gap-3 rounded-md px-2 py-2 hover:bg-accent">
                <ApperIcon name={REMINDER_ICONS[r.type_c] ?? 'Bell'} size={18} className="text-primary" />
                <span className="min-w-0 flex-1 truncate font-medium">{r.Name}</span>
                <span className="text-sm text-muted-foreground">{formatRelativeTime(r.remindAt_c)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-heading text-xl">Recent check-ins</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/checkins">All check-ins</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-1">
            {(logs ?? []).length === 0 && <p className="text-muted-foreground">No conversations logged yet.</p>}
            {(logs ?? []).map((l) => (
              <Link key={l.Id} to={`/checkins/${l.Id}`} className="flex min-h-12 items-center gap-3 rounded-md px-2 py-2 hover:bg-accent">
                <Badge variant="outline" className={MOOD_STYLES[l.mood_c]}>
                  <ApperIcon name={MOOD_ICONS[l.mood_c] ?? 'Meh'} size={14} className="mr-1" />
                  {l.mood_c}
                </Badge>
                <span className="min-w-0 flex-1 truncate font-medium">{l.Name}</span>
                <span className="text-sm text-muted-foreground">{formatRelativeTime(l.loggedAt_c)}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
