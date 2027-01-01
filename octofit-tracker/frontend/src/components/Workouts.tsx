import { CapabilityCard } from './CapabilityCard.js';

type Workout = {
  title: string;
  focus: string;
  minutes: number;
  difficulty: string;
  reason: string;
};

export default function Workouts() {
  return (
    <CapabilityCard<Workout>
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      path="/api/workouts/suggestions/mona%40example.com"
      collectionKey="suggestions"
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
