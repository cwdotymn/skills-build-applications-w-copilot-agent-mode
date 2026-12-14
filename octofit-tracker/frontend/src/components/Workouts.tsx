import { useApiResource } from '../hooks/useApiResource.js';

type WorkoutSuggestion = {
  _id?: string;
  title: string;
  focus?: string;
  minutes?: number;
  difficulty?: string;
  reason?: string;
};
type WorkoutsResponse = { suggestions: WorkoutSuggestion[] };

export default function Workouts() {
  const email = encodeURIComponent('mona@example.com');
  const { data, loading, error } = useApiResource<WorkoutsResponse>(`/api/workouts/suggestions/${email}`);

  return (
    <section className="card">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>
        {loading && <p role="status">Loading workout suggestions...</p>}
        {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
        {data && data.suggestions.length === 0 && <p>No workout suggestions yet.</p>}
        {data && data.suggestions.length > 0 && (
          <ul className="list-group">
            {data.suggestions.map((suggestion, index) => (
              <li className="list-group-item" key={suggestion._id ?? `${suggestion.title}-${index}`}>
                <h3 className="h5">{suggestion.title}</h3>
                {suggestion.focus && <p>Focus: {suggestion.focus}</p>}
                {suggestion.minutes !== undefined && <p>Duration: {suggestion.minutes} minutes</p>}
                {suggestion.difficulty && <p>Difficulty: {suggestion.difficulty}</p>}
                {suggestion.reason && <p>{suggestion.reason}</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
