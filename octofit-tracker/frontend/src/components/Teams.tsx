import { CapabilityCard } from './CapabilityCard.js';

type Team = { name: string; mascot: string; members: string[] };

export default function Teams() {
  return (
    <CapabilityCard<Team>
      title="Teams"
      description="Manage teams and members."
      path="/api/teams"
      collectionKey="teams"
      emptyMessage="No teams yet."
      renderItem={(team) => <>{team.name} · {team.mascot} · {team.members.length} {team.members.length === 1 ? 'member' : 'members'}</>}
    />
  );
}
