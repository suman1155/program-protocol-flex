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
import { MOODS, fromLocalInput, toLocalInput, writeOk } from '@/lib/care';

const blank = () => ({
  Name: '',
  elder_c: null,
  loggedAt_c: toLocalInput(new Date().toISOString()),
  mood_c: 'Neutral',
  transcript_c: '',
});

export default function CheckInFormDialog({ record, open, onOpenChange, onSaved }) {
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
        loggedAt_c: toLocalInput(record.loggedAt_c),
        mood_c: record.mood_c ?? 'Neutral',
        transcript_c: record.transcript_c ?? '',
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
        loggedAt_c: fromLocalInput(form.loggedAt_c),
        mood_c: form.mood_c,
        transcript_c: form.transcript_c,
      };
      const res = editing
        ? await sdk.table('logs_c').update({ Id: record.Id, ...payload })
        : await sdk.table('logs_c').create(payload);
      if (writeOk(res)) {
        toast.success(editing ? 'Check-in updated' : 'Check-in added');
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
          <DialogTitle className="font-heading text-2xl">{editing ? 'Edit check-in' : 'Add a check-in'}</DialogTitle>
          <DialogDescription>A short record of a conversation with the robot.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Topic" htmlFor="ci-name">
            <Input id="ci-name" autoFocus required value={form.Name} onChange={(e) => set('Name', e.target.value)} placeholder="e.g. Morning check-in" />
          </Field>
          <Field label="Elder" htmlFor="ci-elder">
            <LookupPicker table="elders_c" searchField="Name" value={form.elder_c} onChange={(id) => set('elder_c', id)} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="When" htmlFor="ci-when">
              <Input id="ci-when" type="datetime-local" required value={form.loggedAt_c} onChange={(e) => set('loggedAt_c', e.target.value)} />
            </Field>
            <Field label="Mood" htmlFor="ci-mood">
              <OptionSelect id="ci-mood" value={form.mood_c} onChange={(v) => set('mood_c', v)} options={MOODS} />
            </Field>
          </div>
          <Field label="Transcript" htmlFor="ci-transcript" hint="One line per turn, like Robot: … and Shanti: …">
            <Textarea id="ci-transcript" rows={5} value={form.transcript_c} onChange={(e) => set('transcript_c', e.target.value)} placeholder={'Robot: Good morning! How did you sleep?\nShanti: Quite well, thank you.'} />
          </Field>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !form.Name.trim() || !form.elder_c}>
              <SavingLabel saving={saving} verb={editing ? 'Save changes' : 'Add check-in'} />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
