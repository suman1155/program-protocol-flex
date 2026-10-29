import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import { formatLocalDate, DATE_FORMATS } from '@/utils/date';

export const ALERT_TYPES = ['Fall', 'Anomaly', 'Emergency button'];
export const SEVERITIES = ['High', 'Medium'];
export const ALERT_STATUSES = ['New', 'Acknowledged', 'Resolved'];
export const ACTIVITY_LEVELS = ['Low', 'Normal', 'High'];
export const REMINDER_TYPES = ['Medication', 'Routine', 'Appointment'];
export const REPEATS = ['Once', 'Daily', 'Weekly'];
export const MOODS = ['Neutral', 'Positive', 'Distressed'];
export const CONNECTIONS = ['Online', 'Offline'];

const DESTRUCTIVE = 'border-destructive/30 bg-destructive/10 text-destructive';
const WARNING = 'border-warning-border bg-warning-muted text-foreground';
const SUCCESS = 'border-success-border bg-success-muted text-success';
const NEUTRAL = 'border-border bg-muted text-muted-foreground';
const PRIMARY = 'border-primary/30 bg-primary/10 text-primary';

export const ALERT_STATUS_STYLES = { New: DESTRUCTIVE, Acknowledged: WARNING, Resolved: SUCCESS };
export const SEVERITY_STYLES = { High: DESTRUCTIVE, Medium: WARNING };
export const MOOD_STYLES = { Positive: SUCCESS, Neutral: NEUTRAL, Distressed: DESTRUCTIVE };
export const ACTIVITY_STYLES = { Low: WARNING, Normal: NEUTRAL, High: SUCCESS };
export const REMINDER_TYPE_STYLES = { Medication: PRIMARY, Routine: NEUTRAL, Appointment: WARNING };
export const CONNECTION_STYLES = { Online: SUCCESS, Offline: NEUTRAL };

export const ALERT_TYPE_ICONS = { Fall: 'AlertTriangle', Anomaly: 'Activity', 'Emergency button': 'Siren' };
export const MOOD_ICONS = { Positive: 'Smile', Neutral: 'Meh', Distressed: 'Frown' };
export const REMINDER_ICONS = { Medication: 'Pill', Routine: 'Repeat', Appointment: 'CalendarClock' };

export const fmtDate = (iso) => (iso ? formatLocalDate(iso, DATE_FORMATS.SHORT) : '—');

export function toLocalInput(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);

export const todayInput = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const unwrapRows = (r) => {
  if (!r.success) throw new Error(r.message || 'Could not load data');
  return r.data;
};

// Toasts the first validation message and reports whether anything was committed.
export function writeOk(res) {
  if (res.messages && res.messages.length) {
    toast.error(res.messages[0], { description: res.messages.slice(1).join('\n') || undefined });
  }
  return Boolean(res.data && res.data.length);
}

export function useElders() {
  return useFetch(
    () =>
      sdk
        .table('elders_c')
        .select(['Name', 'relation_c', 'dateOfBirth_c', 'deviceId_c', 'connection_c', 'lastSeen_c'])
        .orderBy('Name')
        .fetch()
        .then(unwrapRows),
    []
  );
}

export const adherencePct = (taken, missed) => {
  const total = (taken ?? 0) + (missed ?? 0);
  return total ? Math.round(((taken ?? 0) / total) * 100) : 0;
};
