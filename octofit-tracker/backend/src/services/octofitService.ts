import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function record(input: unknown, label: string): Record<string, unknown> {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, `${label} must be an object`);
  }
  return input as Record<string, unknown>;
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw httpError(400, `${field} is required`);
  }
  return value.trim();
}

function requiredObjectId(value: unknown, field: string): string {
  if (typeof value !== 'string' || !mongoose.isValidObjectId(value)) {
    throw httpError(400, `${field} must be a valid ID`);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = record(input, 'Activity');
  const userId = requiredObjectId(body.userId, 'userId');
  const teamId = requiredObjectId(body.teamId, 'teamId');
  const type = requiredString(body.type, 'type');
  const minutes = body.minutes;
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError(400, 'minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user || !team) {
    throw httpError(404, 'The referenced user or team does not exist');
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = record(input, 'Team');
  const name = requiredString(body.name, 'name');
  const mascot = requiredString(body.mascot, 'mascot');
  const membersInput = body.members ?? [];
  if (!Array.isArray(membersInput)) {
    throw httpError(400, 'members must be an array of user IDs');
  }

  const members = [...new Set(membersInput.map((member) => requiredObjectId(member, 'member')))];
  if (members.length > 0) {
    const existingMembers = await User.find({ _id: { $in: members } }).select('_id').lean();
    if (existingMembers.length !== members.length) {
      throw httpError(404, 'One or more team members do not exist');
    }
  }

  return Team.create({ name, mascot, members });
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
        teamName: '$name',
        totalPoints: { $sum: '$activities.points' },
      },
    },
    { $sort: { totalPoints: -1, teamName: 1 } },
  ]);

  return teams.map((team, index) => ({ ...team, rank: index + 1 }));
}

function focusForActivity(type: string): string | undefined {
  switch (type.toLowerCase()) {
    case 'run':
    case 'cycle':
      return 'endurance';
    case 'strength':
      return 'strength';
    case 'walk':
      return 'mobility';
    default:
      return undefined;
  }
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw httpError(404, 'No user found for that email address');
  }

  const [workouts, recentActivities] = await Promise.all([
    Workout.find().lean(),
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).select('type').lean(),
  ]);
  const recentActivity = recentActivities[0];
  const activityFocus = recentActivity ? focusForActivity(recentActivity.type) : undefined;
  const preferredFocus = workouts.some((workout) => workout.focus === user.fitnessGoal)
    ? user.fitnessGoal
    : activityFocus && workouts.some((workout) => workout.focus === activityFocus)
      ? activityFocus
      : undefined;

  return workouts
    .sort((left, right) => Number(right.focus === preferredFocus) - Number(left.focus === preferredFocus))
    .map((workout) => ({
      ...workout,
      reason: workout.focus === user.fitnessGoal
        ? `Matches your ${user.fitnessGoal} fitness goal.`
        : workout.focus === activityFocus
          ? `Builds on your recent ${recentActivity?.type} activity.`
          : `Supports your ${workout.focus} training.`,
    }));
}

export { User };
