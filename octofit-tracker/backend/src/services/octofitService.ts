import { Activity, Team, User, Workout } from '../models/index.js';

type ActivityInput = {
  userId: string;
  teamId: string;
  type: string;
  minutes: number;
};

type TeamInput = {
  name: string;
  mascot: string;
  members: string[];
};

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

// Reject malformed IDs before they reach Mongoose queries and trigger cast errors.
function isObjectId(input: unknown): input is string {
  return typeof input === 'string' && /^[\da-f]{24}$/i.test(input);
}

function normalizeFocus(value: string) {
  const normalized = value.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'cardio', 'endurance'].includes(normalized)) return 'endurance';
  if (['strength', 'weights', 'weight training'].includes(normalized)) return 'strength';
  if (['walk', 'walking', 'yoga', 'stretching', 'mobility'].includes(normalized)) return 'mobility';
  return normalized;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity details are required');
  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) throw httpError(400, 'Valid userId and teamId are required');
  if (typeof type !== 'string' || type.trim().length === 0) throw httpError(400, 'Activity type is required');
  if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1) {
    throw httpError(400, 'Minutes must be a positive whole number');
  }

  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists || !teamExists) throw httpError(404, 'User or team was not found');

  const activity: ActivityInput = { userId, teamId, type: type.trim(), minutes };
  return Activity.create({
    user: activity.userId,
    team: activity.teamId,
    type: activity.type,
    minutes: activity.minutes,
    points: activity.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Team details are required');
  const { name, mascot } = input;
  const members = input.members ?? [];
  if (typeof name !== 'string' || name.trim().length === 0) throw httpError(400, 'Team name is required');
  if (typeof mascot !== 'string' || mascot.trim().length === 0) throw httpError(400, 'Team mascot is required');
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw httpError(400, 'Team members must be valid user IDs');
  }

  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== new Set(members).size) throw httpError(404, 'One or more team members were not found');
  }

  const team: TeamInput = { name: name.trim(), mascot: mascot.trim(), members };
  return Team.create(team);
}

export async function getLeaderboard() {
  const teams = await Team.aggregate<{ teamName: string; totalPoints: number }>([
    {
      $lookup: {
        from: Activity.collection.name,
        localField: '_id',
        foreignField: 'team',
        as: 'activities',
      },
    },
    {
      $project: {
        _id: 0,
        teamName: '$name',
        totalPoints: { $sum: '$activities.points' },
      },
    },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);
  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User was not found');

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5).lean();
  const recentActivity = recentActivities[0];
  let focus = recentActivity ? normalizeFocus(recentActivity.type) : normalizeFocus(user.fitnessGoal);
  let reason = recentActivity
    ? `Recommended based on your recent ${recentActivity.type} activity.`
    : `Recommended based on your ${user.fitnessGoal} goal.`;
  let workouts = await Workout.find({ focus }).sort({ title: 1 }).limit(3).lean();

  if (workouts.length === 0 && recentActivity) {
    focus = normalizeFocus(user.fitnessGoal);
    reason = `Recommended based on your ${user.fitnessGoal} goal.`;
    workouts = await Workout.find({ focus }).sort({ title: 1 }).limit(3).lean();
  }

  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
