import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import OptionSelect from '@/components/care/OptionSelect';
import { Field, SavingLabel } from '@/components/care/CareParts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CONNECTIONS, writeOk } from '@/lib/care';

const blank = () => ({
  Name: '',
  relation_c: '',
  dateOfBirth_c: '',
  deviceId_c: '',
  connection_c: 'Offline',
  notes_c: '',
});

export default function ElderFormDialog({ record, open, onOpenChange, onSaved }) {
  const [form, setForm] = useState(blank());
  const [saving, setSaving] = useState(false);
  const editing = Boolean(record);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!open) return;
    if (record) {
      setForm({
        Name: record.Name ?? '',
        relation_c: record.relation_c ?? '',
        dateOfBirth_c: record.dateOfBirth_c ?? '',
        deviceId_c: record.deviceId_c ?? '',
        connection_c: record.connection_c ?? 'Offline',
        notes_c: record.notes_c ?? '',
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
        relation_c: form.relation_c,
        dateOfBirth_c: form.dateOfBirth_c || null,
        deviceId_c: form.deviceId_c.trim(),
        connection_c: form.connection_c,
        notes_c: form.notes_c,
      };
      const res = editing
        ? await sdk.table('elders_c').update({ Id: record.Id, ...payload })
        : await sdk.table('elders_c').create(payload);
      if (writeOk(res)) {
        toast.success(editing ? 'Profile updated' : 'Robot linked — their profile is ready');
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
          <DialogTitle className="font-heading text-2xl">{editing ? 'Edit profile' : 'Link a robot'}</DialogTitle>
          <DialogDescription>
            {editing ? 'Update who this is and which robot is linked.' : 'Enter the person you care for and the device ID printed on the robot.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Full name" htmlFor="eld-name">
            <Input id="eld-name" autoFocus required value={form.Name} onChange={(e) => set('Name', e.target.value)} placeholder="e.g. Shanti Mukherjee" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Relationship to you" htmlFor="eld-rel">
              <Input id="eld-rel" value={form.relation_c} onChange={(e) => set('relation_c', e.target.value)} placeholder="Mother" />
            </Field>
            <Field label="Date of birth" htmlFor="eld-dob">
              <Input id="eld-dob" type="date" value={form.dateOfBirth_c} onChange={(e) => set('dateOfBirth_c', e.target.value)} />
            </Field>
            <Field label="Robot device ID" htmlFor="eld-device">
              <Input id="eld-device" required value={form.deviceId_c} onChange={(e) => set('deviceId_c', e.target.value)} placeholder="CM-ROBO-2041" />
            </Field>
            <Field label="Robot status" htmlFor="eld-conn">
              <OptionSelect id="eld-conn" value={form.connection_c} onChange={(v) => set('connection_c', v)} options={CONNECTIONS} />
            </Field>
          </div>
          <Field label="Care notes" htmlFor="eld-notes" hint="Anything a new caregiver should know.">
            <Textarea id="eld-notes" rows={3} value={form.notes_c} onChange={(e) => set('notes_c', e.target.value)} placeholder="Prefers Bengali for reminders. Morning tea at 7…" />
          </Field>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !form.Name.trim() || !form.deviceId_c.trim()}>
              <SavingLabel saving={saving} verb={editing ? 'Save changes' : 'Link robot'} />
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
