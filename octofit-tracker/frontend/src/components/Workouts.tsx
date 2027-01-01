import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = {
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
  reason: string;
};

function loadWorkoutSuggestions() {
  return getJson<{ suggestions: Workout[] }>('/api/workouts/suggestions/mona%40example.com')
    .then(({ suggestions }) => suggestions);
}

export default function Workouts() {
  return (
    <CapabilityCard<Workout>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      load={loadWorkoutSuggestions}
      emptyMessage="No workout suggestions yet."
      renderItem={(workout) => (
        <>
          <strong>{workout.title}</strong> · {workout.focus} · {workout.minutes} min · {workout.difficulty}
          <p className="mb-0">{workout.reason}</p>
        </>
      )}
    />
  );
}
