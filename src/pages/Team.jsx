import { useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { sdk } from '@/services/sdk';
import { useFetch } from '@/hooks/useFetch';
import ApperIcon from '@/components/ApperIcon';
import { ListSkeleton } from '@/components/PageSkeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import OptionSelect from '@/components/care/OptionSelect';
import { ConfirmDelete, ElderAvatar, EmptyState, ErrorState, Field, PageHeader, SavingLabel } from '@/components/care/CareParts';
import { PROFILES } from '@/services/userPermissions';
import { formatRelativeTime } from '@/utils/date';

export const route = { path: '/team', layout: 'owner', access: "profile === 'Primary_c'" };

const INVITABLE = Object.entries(PROFILES)
  .filter(([, p]) => !p.isPublic && !p.canManageTeam)
  .map(([value, p]) => ({ value, label: p.label }));

export default function Team() {
  const me = useSelector((s) => s.user.user);
  const [email, setEmail] = useState('');
  const [inviteProfile, setInviteProfile] = useState('Caregiver_c');
  const [inviting, setInviting] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const { data: members, loading: membersLoading, error: membersError, run: refetchMembers } = useFetch(
    () => sdk.teams.getMembers(0, 100).then((r) => r.data ?? []),
    []
  );
  const { data: invites, error: invitesError, run: refetchInvites } = useFetch(
    () => sdk.teams.getInvitedMembers(0, 100).then((r) => r.data ?? []),
    []
  );

  const isMe = (m) => Boolean(me?.Email) && String(m.email).toLowerCase() === String(me.Email).toLowerCase();

  async function invite(e) {
    e.preventDefault();
    setInviting(true);
    try {
      await sdk.teams.inviteUsers({ invitations: [{ email: email.trim(), profileName: inviteProfile }] });
      toast.success(`Invitation sent to ${email.trim()}`);
      setEmail('');
      refetchInvites();
    } catch (err) {
      toast.error(err?.message || 'We could not send that invitation');
    } finally {
      setInviting(false);
    }
  }

  async function changeRole(member, profile) {
    try {
      await sdk.teams.updateMemberProfile(member.id, { profile });
      toast.success(`${member.name} is now a ${PROFILES[profile]?.label.toLowerCase()}`);
      refetchMembers();
    } catch (err) {
      toast.error(err?.message || 'We could not change that role');
    }
  }

  async function removeMember() {
    setRemoving(true);
    try {
      await sdk.teams.deleteMember(removeTarget.id);
      toast.success(`${removeTarget.name} was removed`);
      setRemoveTarget(null);
      refetchMembers();
    } catch (err) {
      toast.error(err?.message || 'We could not remove that person');
    } finally {
      setRemoving(false);
    }
  }

  async function resend(row) {
    try {
      await sdk.teams.resendInvitation(row.invitationId);
      toast.success(`Invitation re-sent to ${row.invitedEmail}`);
    } catch (err) {
      toast.error(err?.message || 'We could not resend that invitation');
    }
  }

  async function cancelInvite() {
    setCancelling(true);
    try {
      await sdk.teams.deleteInvitation(cancelTarget.invitationId);
      toast.success('Invitation cancelled');
      setCancelTarget(null);
      refetchInvites();
    } catch (err) {
      toast.error(err?.message || 'We could not cancel that invitation');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Family and caregivers" description="Everyone here sees the same alerts in real time, so one acknowledgement covers the whole family." />

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">Invite someone</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={invite} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
            <Field label="Email address" htmlFor="invite-email">
              <Input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="sibling@example.com" />
            </Field>
            <Field label="Role" htmlFor="invite-role">
              <OptionSelect id="invite-role" value={inviteProfile} onChange={setInviteProfile} options={INVITABLE} />
            </Field>
            <Button type="submit" disabled={inviting || !email.trim()} className="min-h-10">
              <SavingLabel saving={inviting} verb="Send invite" busy="Sending…" />
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">Members</CardTitle>
        </CardHeader>
        <CardContent>
          {membersError ? (
            <ErrorState message={membersError.message} onRetry={refetchMembers} />
          ) : membersLoading && members === undefined ? (
            <ListSkeleton rows={3} />
          ) : (members ?? []).length === 0 ? (
            <EmptyState icon="Users" title="Just you so far" description="Invite a sibling or a paid caregiver and they will see the same alerts you do." />
          ) : (
            <ul className="divide-y divide-border">
              {(members ?? []).map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
                  <ElderAvatar name={m.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">
                      {m.name} {isMe(m) && <Badge variant="secondary" className="ml-1">You</Badge>}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{m.email}</p>
                  </div>
                  <OptionSelect
                    value={m.profile?.name}
                    onChange={(v) => changeRole(m, v)}
                    options={Object.entries(PROFILES).filter(([, p]) => !p.isPublic).map(([value, p]) => ({ value, label: p.label }))}
                    disabled={isMe(m)}
                    className="w-48"
                  />
                  <Button variant="ghost" size="icon" disabled={isMe(m)} onClick={() => setRemoveTarget(m)} aria-label={`Remove ${m.name}`} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                    <ApperIcon name="Trash2" size={18} />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-xl">Waiting to join</CardTitle>
        </CardHeader>
        <CardContent>
          {invitesError ? (
            <ErrorState message={invitesError.message} onRetry={refetchInvites} />
          ) : (invites ?? []).length === 0 ? (
            <p className="text-muted-foreground">No pending invitations.</p>
          ) : (
            <ul className="divide-y divide-border">
              {(invites ?? []).map((row) => (
                <li key={row.invitationId} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{row.invitedEmail}</p>
                    <p className="text-sm text-muted-foreground">Invited {formatRelativeTime(row.createdOn)}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => resend(row)}>
                    Resend
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setCancelTarget(row)} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                    Cancel
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ConfirmDelete
        open={Boolean(removeTarget)}
        onOpenChange={(o) => !o && setRemoveTarget(null)}
        busy={removing}
        title={`Remove ${removeTarget?.name ?? ''}?`}
        description="They will no longer see alerts or summaries for anyone in this family."
        onConfirm={removeMember}
      />
      <ConfirmDelete
        open={Boolean(cancelTarget)}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        busy={cancelling}
        title="Cancel this invitation?"
        description={`${cancelTarget?.invitedEmail ?? 'This person'} will no longer be able to join with the link they were sent.`}
        onConfirm={cancelInvite}
      />
    </div>
  );
}
