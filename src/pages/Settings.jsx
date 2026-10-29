import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { getProfileMeta } from '@/services/userPermissions';
import ApperIcon from '@/components/ApperIcon';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState, PageHeader } from '@/components/care/CareParts';

export const route = { path: '/settings', layout: 'owner', access: 'authenticated' };

const PREFS = [
  { key: 'notifyAlerts_c', title: 'Alert notifications', hint: 'Falls, unusual readings and emergency presses. These are urgent, so we recommend leaving them on.' },
  { key: 'notifyReminders_c', title: 'Reminder confirmations', hint: 'A nudge when the robot confirms a medication or routine reminder was acted on.' },
  { key: 'notifySummaries_c', title: 'Daily summary ready', hint: 'A quiet note each evening when the day is written up.' },
];

export default function Settings() {
  const me = useSelector((s) => s.user.user);
  const userId = me?.userId ?? me?.Id;
  const [savingKey, setSavingKey] = useState(null);

  const { data: prefs, setData, error, run } = useFetch(async () => {
    const res = await sdk.admin.get('user', userId);
    return res?.data ?? res ?? {};
  }, [userId]);

  async function toggle(key, next) {
    setSavingKey(key);
    setData((d) => ({ ...d, [key]: next }));
    try {
      const res = await sdk.admin.update('user', { Id: userId, [key]: next });
      if (res && res.success === false) throw new Error(res.message || 'Not saved');
      toast.success('Preference saved');
    } catch (err) {
      setData((d) => ({ ...d, [key]: !next }));
      toast.error(err?.message || 'We could not save that preference. It was put back.');
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title="Settings" description="Choose what CareMate tells you about, and manage your account." />

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">Notifications</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {error ? (
            <ErrorState message={error.message} onRetry={run} />
          ) : prefs === undefined ? (
            <>
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </>
          ) : (
            PREFS.map((p) => (
              <div key={p.key} className="flex items-start justify-between gap-4 rounded-md border border-border p-4">
                <div>
                  <label htmlFor={p.key} className="font-medium">{p.title}</label>
                  <p className="text-sm text-muted-foreground">{p.hint}</p>
                </div>
                <Switch id={p.key} checked={Boolean(prefs[p.key])} disabled={savingKey === p.key} onCheckedChange={(v) => toggle(p.key, v)} />
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">Your account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Signed in as</dt>
              <dd className="font-medium">{me?.Email}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="font-medium">{getProfileMeta(me?.profile)?.label ?? me?.profile}</dd>
            </div>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild className="min-h-11">
              <Link to="/change-password">
                <ApperIcon name="KeyRound" size={16} /> Change password
              </Link>
            </Button>
            <Button variant="outline" asChild className="min-h-11">
              <Link to="/elders">
                <ApperIcon name="HeartHandshake" size={16} /> Manage linked robots
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
