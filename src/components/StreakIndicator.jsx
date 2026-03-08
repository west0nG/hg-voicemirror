export default function StreakIndicator({ streak }) {
  if (streak === 0) {
    return (
      <p className="text-sm text-gray-500 text-center">Start your streak today</p>
    );
  }

  return (
    <p className="text-sm text-blue-600 font-medium text-center">
      🔥 {streak} {streak === 1 ? 'day' : 'days'} streak
    </p>
  );
}
