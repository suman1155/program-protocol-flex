import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import LookupPicker from '@/components/LookupPicker';
import OptionSelect from '@/components/care/OptionSelect';
import { Field, SavingLabel } from '@/components/care/CareParts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { REMINDER_TYPES, REPEATS, fromLocalInput, toLocalInput, writeOk } from '@/lib/care';

const blank = (elderId) => ({
  Name: '',
  elder_c: elderId ?? null,
  type_c: 'Medication',
  repeat_c: 'Daily',
  remindAt_c: toLocalInput(new Date(Date.now() + 3600 * 1000).toISOString()),
  spokenMessage_c: '',
  active_c: true,
});

export default function ReminderFormDialog({ record, open, onOpenChange, onSaved }) {
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const editing = Boolean(record);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!open) return;
    if (record) {
      setForm({
        Name: record.Name ?? '',
        elder_c: record.elder_c?.Id ?? null,
        type_c: record.type_c ?? 'Medication',
        repeat_c: record.repeat_c ?? 'Daily',
        remindAt_c: toLocalInput(record.remindAt_c),
        spokenMessage_c: record.spokenMessage_c ?? '',
        active_c: record.active_c ?? true,
      });
    } else {
      setForm(blank());
    }
  }, [open, record]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        Name: form.Name.trim(),
        elder_c: form.elder_c,
        type_c: form.type_c,
        repeat_c: form.repeat_c,
        remindAt_c: fromLocalInput(form.remindAt_c),
        spokenMessage_c: form.spokenMessage_c,
        active_c: form.active_c,
      };
      const res = editing
        ? await sdk.table('reminders_c').update({ Id: record.Id, ...payload })
        : await sdk.table('reminders_c').create(payload);
      if (writeOk(res)) {
        toast.success(editing ? 'Reminder updated' : 'Reminder added — the robot will say it aloud');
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
          <DialogTitle className="font-heading text-2xl">{editing ? 'Edit reminder' : 'New reminder'}</DialogTitle>
          <DialogDescription>The robot will speak this aloud at the time you choose.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Reminder" htmlFor="rem-name">
            <Input id="rem-name" autoFocus required value={form.Name} onChange={(e) => set('Name', e.target.value)} placeholder="e.g. Blood pressure tablet" />
          </Field>
          <Field label="Elder" htmlFor="rem-elder">
            <LookupPicker table="elders_c" searchField="Name" value={form.elder_c} onChange={(id) => set('elder_c', id)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" htmlFor="rem-type">
              <OptionSelect id="rem-type" value={form.type_c} onChange={(v) => set('type_c', v)} options={REMINDER_TYPES} />
            </Field>
            <Field label="Repeats" htmlFor="rem-repeat">
              <OptionSelect id="rem-repeat" value={form.repeat_c} onChange={(v) => set('repeat_c', v)} options={REPEATS} />
            </Field>
          </div>
          <Field label="Next reminder" htmlFor="rem-at">
            <Input id="rem-at" type="datetime-local" required value={form.remindAt_c} onChange={(e) => set('remindAt_c', e.target.value)} />
          </Field>
          <Field label="What the robot says" htmlFor="rem-msg" hint="Warm and short works best. Use their name.">
            <Textarea id="rem-msg" rows={3} value={form.spokenMessage_c} onChange={(e) => set('spokenMessage_c', e.target.value)} placeholder="Time for your tablet, Shanti. One with a glass of water, please." />
          </Field>
          <div className="flex min-h-11 items-center justify-between rounded-md border border-border px-3">
            <label htmlFor="rem-active" className="text-sm font-medium">Active</label>
            <Switch id="rem-active" checked={form.active_c} onCheckedChange={(v) => set('active_c', v)} />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !form.Name.trim() || !form.elder_c || !form.remindAt_c}>
              <SavingLabel saving={saving} verb={editing ? 'Save changes' : 'Add reminder'} />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
