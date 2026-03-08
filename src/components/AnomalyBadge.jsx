const CONFIG = {
  normal: { label: 'Normal', classes: 'bg-green-100 text-green-800' },
  watch: { label: 'Watch', classes: 'bg-amber-100 text-amber-800' },
  alert: { label: 'Alert', classes: 'bg-red-100 text-red-800' },
  low_quality: { label: 'Low Signal', classes: 'bg-gray-100 text-gray-700' },
};

export default function AnomalyBadge({ level }) {
  const { label, classes } = CONFIG[level] ?? CONFIG.low_quality;

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${classes}`}>
      {label}
    </span>
  );
}
