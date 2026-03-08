import { Link } from 'react-router-dom';

const TABS = [
  { id: 'checkin', label: 'Check-in', icon: '🎙', to: '/checkin' },
  { id: 'dashboard', label: 'Timeline', icon: '📊', to: '/dashboard' },
];

export default function Navigation({ activePage }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex items-stretch z-50">
      {TABS.map(({ id, label, icon, to }) => (
        <Link
          key={id}
          to={to}
          className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 text-xs font-medium transition-colors ${
            activePage === id ? 'text-blue-600 bg-blue-50/60' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
          }`}
        >
          <span className="text-xl leading-none">{icon}</span>
          <span>{label}</span>
        </Link>
      ))}
      <button
        onClick={() => window.open('/brief', '_blank')}
        className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 text-xs font-medium transition-colors ${
          activePage === 'brief' ? 'text-blue-600 bg-blue-50/60' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
        }`}
      >
        <span className="text-xl leading-none">📋</span>
        <span>For Your Doctor</span>
      </button>
    </nav>
  );
}
