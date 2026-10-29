import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import LookupPicker from '@/components/LookupPicker';
import OptionSelect from '@/components/care/OptionSelect';
import { Field, SavingLabel } from '@/components/care/CareParts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ALERT_STATUSES, ALERT_TYPES, SEVERITIES, fromLocalInput, toLocalInput, writeOk } from '@/lib/care';

const blank = (elderId) => ({
  Name: '',
  elder_c: elderId ?? null,
  type_c: 'Fall',
  severity_c: 'High',
  status_c: 'New',
  alertTime_c: toLocalInput(new Date().toISOString()),
  aiNote_c: '',
});

export default function AlertFormDialog({ record, open, onOpenChange, onSaved, defaultElderId }) {
  const [form, setForm] = useState(blank(defaultElderId));
  const [saving, setSaving] = useState(false);
  const editing = Boolean(record);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!open) return;
    if (record) {
      setForm({
        Name: record.Name ?? '',
        elder_c: record.elder_c?.Id ?? null,
        type_c: record.type_c ?? 'Fall',
        severity_c: record.severity_c ?? 'High',
        status_c: record.status_c ?? 'New',
        alertTime_c: toLocalInput(record.alertTime_c),
        aiNote_c: record.aiNote_c ?? '',
      });
    } else {
      setForm(blank(defaultElderId));
    }
  }, [open, record, defaultElderId]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        Name: form.Name.trim(),
        elder_c: form.elder_c,
        type_c: form.type_c,
        severity_c: form.severity_c,
        status_c: form.status_c,
        alertTime_c: fromLocalInput(form.alertTime_c),
        aiNote_c: form.aiNote_c,
      };
      const res = editing
        ? await sdk.table('alerts_c').update({ Id: record.Id, ...payload })
        : await sdk.table('alerts_c').create(payload);
      if (writeOk(res)) {
        toast.success(editing ? 'Alert updated' : 'Alert raised — caregivers have been notified');
        onOpenChange(false);
        onSaved?.(res.data[0]);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{editing ? 'Edit alert' : 'Simulate a robot alert'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Correct the details of this alert.'
              : 'This mimics the robot posting an event, so you can see the full flow end to end.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Alert title" htmlFor="alert-name">
            <Input
              id="alert-name"
              autoFocus
              required
              value={form.Name}
              onChange={(e) => set('Name', e.target.value)}
              placeholder="e.g. Possible fall in the kitchen"
            />
          </Field>
          <Field label="Elder" htmlFor="alert-elder">
            <LookupPicker
              table="elders_c"
              searchField="Name"
              value={form.elder_c}
              onChange={(id) => set('elder_c', id)}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="alert-type">
              <OptionSelect id="alert-type" value={form.type_c} onChange={(v) => set('type_c', v)} options={ALERT_TYPES} />
            </Field>
            <Field label="Severity" htmlFor="alert-severity">
              <OptionSelect id="alert-severity" value={form.severity_c} onChange={(v) => set('severity_c', v)} options={SEVERITIES} />
            </Field>
            {editing && (
              <Field label="Status" htmlFor="alert-status">
                <OptionSelect id="alert-status" value={form.status_c} onChange={(v) => set('status_c', v)} options={ALERT_STATUSES} />
              </Field>
            )}
            <Field label="Happened at" htmlFor="alert-time">
              <Input
                id="alert-time"
                type="datetime-local"
                value={form.alertTime_c}
                onChange={(e) => set('alertTime_c', e.target.value)}
              />
            </Field>
          </div>
          <Field label="AI note" htmlFor="alert-note" hint="One or two lines on what the robot noticed.">
            <Textarea
              id="alert-note"
              rows={3}
              value={form.aiNote_c}
              onChange={(e) => set('aiNote_c', e.target.value)}
              placeholder="Sudden drop near the sofa, then no movement for 40 seconds…"
            />
          </Field>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !form.Name.trim() || !form.elder_c}>
              <SavingLabel saving={saving} verb={editing ? 'Save changes' : 'Raise alert'} />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
