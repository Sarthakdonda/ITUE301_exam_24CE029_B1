import Icon from './Icon.jsx';

export default function StatCard({ icon, label, value, tone = 'blue', loading = false }) {
  return <div className={`stat stat-${tone}`}>
    <span className="stat-icon"><Icon name={icon} size={19}/></span>
    <div className="stat-body"><span className="stat-label">{label}</span><strong className="stat-value">{loading ? <span className="skeleton skeleton-value"/> : value}</strong></div>
  </div>;
}
