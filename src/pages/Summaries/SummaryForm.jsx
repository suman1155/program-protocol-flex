import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import LookupPicker from '@/components/LookupPicker';
import OptionSelect from '@/components/care/OptionSelect';
import { Field, SavingLabel } from '@/components/care/CareParts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ACTIVITY_LEVELS, todayInput, writeOk } from '@/lib/care';

const num = (v) => (v === '' || v === null || v === undefined ? null : Number(v));

const blank = () => ({
  Name: '',
  elder_c: null,
  summaryDate_c: todayInput(),
  moodSummary_c: '',
  activityLevel_c: 'Normal',
  medsTaken_c: '',
  medsMissed_c: '',
  avgPulse_c: '',
  avgSpo2_c: '',
  sleepHours_c: '',
  fullSummary_c: '',
});

export default function SummaryForm({ record }) {
  const navigate = useNavigate();
  const editing = Boolean(record);
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!record) return;
    setForm({
      Name: record.Name ?? '',
      elder_c: record.elder_c?.Id ?? null,
      summaryDate_c: record.summaryDate_c ?? todayInput(),
      moodSummary_c: record.moodSummary_c ?? '',
      activityLevel_c: record.activityLevel_c ?? 'Normal',
      medsTaken_c: record.medsTaken_c ?? '',
      medsMissed_c: record.medsMissed_c ?? '',
      avgPulse_c: record.avgPulse_c ?? '',
      avgSpo2_c: record.avgSpo2_c ?? '',
      sleepHours_c: record.sleepHours_c ?? '',
      fullSummary_c: record.fullSummary_c ?? '',
    });
  }, [record]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        Name: form.Name.trim(),
        elder_c: form.elder_c,
        summaryDate_c: form.summaryDate_c,
        moodSummary_c: form.moodSummary_c,
        activityLevel_c: form.activityLevel_c,
        medsTaken_c: num(form.medsTaken_c),
        medsMissed_c: num(form.medsMissed_c),
        avgPulse_c: num(form.avgPulse_c),
        avgSpo2_c: num(form.avgSpo2_c),
        sleepHours_c: num(form.sleepHours_c),
        fullSummary_c: form.fullSummary_c,
      };
      const res = editing
        ? await sdk.table('summaries_c').update({ Id: record.Id, ...payload })
        : await sdk.table('summaries_c').create(payload);
      if (writeOk(res)) {
        toast.success(editing ? 'Summary updated' : 'Summary added');
        navigate(`/summaries/${res.data[0].Id}`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">The day</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field label="Headline" htmlFor="sum-name" className="sm:col-span-2">
            <Input id="sum-name" autoFocus required value={form.Name} onChange={(e) => set('Name', e.target.value)} placeholder="e.g. Thu 29 Oct — a steady, cheerful day" />
          </Field>
          <Field label="Elder" htmlFor="sum-elder">
            <LookupPicker table="elders_c" searchField="Name" value={form.elder_c} onChange={(id) => set('elder_c', id)} />
          </Field>
          <Field label="Date" htmlFor="sum-date">
            <Input id="sum-date" type="date" required value={form.summaryDate_c} onChange={(e) => set('summaryDate_c', e.target.value)} />
          </Field>
          <Field label="Mood in a line" htmlFor="sum-mood">
            <Input id="sum-mood" value={form.moodSummary_c} onChange={(e) => set('moodSummary_c', e.target.value)} placeholder="Cheerful and chatty" />
          </Field>
          <Field label="Activity level" htmlFor="sum-activity">
            <OptionSelect id="sum-activity" value={form.activityLevel_c} onChange={(v) => set('activityLevel_c', v)} options={ACTIVITY_LEVELS} />
          </Field>
          <Field label="Full summary" htmlFor="sum-full" className="sm:col-span-2" hint="A short paragraph a family member can read in 20 seconds.">
            <Textarea id="sum-full" rows={5} value={form.fullSummary_c} onChange={(e) => set('fullSummary_c', e.target.value)} placeholder="She woke at 6:40, had tea on the balcony and took all her medications on time…" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">Health readings</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Medications taken" htmlFor="sum-taken">
            <Input id="sum-taken" type="number" min="0" value={form.medsTaken_c} onChange={(e) => set('medsTaken_c', e.target.value)} placeholder="3" />
          </Field>
          <Field label="Medications missed" htmlFor="sum-missed">
            <Input id="sum-missed" type="number" min="0" value={form.medsMissed_c} onChange={(e) => set('medsMissed_c', e.target.value)} placeholder="0" />
          </Field>
          <Field label="Sleep (hours)" htmlFor="sum-sleep">
            <Input id="sum-sleep" type="number" step="0.1" min="0" value={form.sleepHours_c} onChange={(e) => set('sleepHours_c', e.target.value)} placeholder="7.0" />
          </Field>
          <Field label="Average pulse (bpm)" htmlFor="sum-pulse">
            <Input id="sum-pulse" type="number" min="0" value={form.avgPulse_c} onChange={(e) => set('avgPulse_c', e.target.value)} placeholder="74" />
          </Field>
          <Field label="Average SpO2 (%)" htmlFor="sum-spo2">
            <Input id="sum-spo2" type="number" min="0" max="100" value={form.avgSpo2_c} onChange={(e) => set('avgSpo2_c', e.target.value)} placeholder="97" />
          </Field>
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => navigate(editing ? `/summaries/${record.Id}` : '/summaries')} disabled={saving} className="min-h-11">
          Cancel
        </Button>
        <Button type="submit" disabled={saving || !form.Name.trim() || !form.elder_c || !form.summaryDate_c} className="min-h-11">
          <SavingLabel saving={saving} verb={editing ? 'Save changes' : 'Add summary'} />
        </Button>
      </div>
    </form>
  );
}
