import { useApiResource } from '../hooks/useApiResource.js';

type TeamMember = string | { name: string };
type Team = { _id?: string; name: string; mascot?: string; members: TeamMember[] };
type TeamsResponse = { teams: Team[] };

export default function Teams() {
  const { data, loading, error } = useApiResource<TeamsResponse>('/api/teams');

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Teams</h2>
        <p>Manage teams and members.</p>
        {loading && <p role="status">Loading teams...</p>}
        {error && <p role="alert">Unable to load teams: {error}</p>}
        {data && data.teams.length === 0 && <p>No teams yet.</p>}
        {data && data.teams.length > 0 && (
          <ul className="list-group">
            {data.teams.map((team, index) => (
              <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
                <h3 className="h5">{team.name}</h3>
                {team.mascot && <p>Mascot: {team.mascot}</p>}
                <p>
                  Members: {team.members.length > 0
                    ? team.members.map((member) => typeof member === 'string' ? member : member.name).join(', ')
                    : 'None'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
