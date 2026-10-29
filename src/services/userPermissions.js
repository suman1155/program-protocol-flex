import { createPermissions } from '@/services/permissions';

export const PROFILES = {
  Primary_c: { label: 'Primary caregiver', isDefault: false, isPublic: false, canManageTeam: true, reportsTo: null },
  Family_c: { label: 'Family member', isDefault: false, isPublic: false, canManageTeam: false, reportsTo: 'Primary_c' },
  Caregiver_c: { label: 'Caregiver', isDefault: true, isPublic: false, canManageTeam: false, reportsTo: 'Primary_c' },
};

const TABLE_PERMISSIONS = {
  Primary_c: {
    elders_c: { access: 'Full' },
    alerts_c: { access: 'Full' },
    summaries_c: { access: 'Full' },
    reminders_c: { access: 'Full' },
    logs_c: { access: 'Full' },
  },
  Family_c: {
    elders_c: { access: 'Read' },
    alerts_c: { access: 'Read,Create,Update' },
    summaries_c: { access: 'Read,Create,Update' },
    reminders_c: { access: 'Read,Create,Update,Delete' },
    logs_c: { access: 'Read,Create,Update' },
  },
  Caregiver_c: {
    elders_c: { access: 'Read' },
    alerts_c: { access: 'Read,Create,Update' },
    summaries_c: { access: 'Read' },
    reminders_c: { access: 'Read,Create,Update' },
    logs_c: { access: 'Read' },
  },
};

export const { getProfileMeta, getTableAccess, getFieldAccess } = createPermissions(PROFILES, TABLE_PERMISSIONS);
