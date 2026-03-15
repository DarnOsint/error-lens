import React, { useState, useEffect } from 'react';
import { api } from '../api.js';

export default function Dashboard({ project, onViewIssues }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.getStats(project.id).then(setStats).catch(() => {});
  }, [project.id]);

  const maxDaily = stats?.daily?.reduce((m, d) => Math.max(m, d.count), 1) || 1;

  return (
    <div className="flex-1 overflow-auto p-6">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-100">{project.name}</h1>
        <p className="text-xs text-gray-500 mt-1">DSN: <code className="bg-gray-800 px-1 rounded">{project.dsn}</code></p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Issues', value: stats?.total ?? '—', color: 'text-gray-300' },
          { label: 'Unresolved', value: stats?.unresolved ?? '—', color: 'text-red-400', onClick: onViewIssues },
          { label: 'Today', value: stats?.today ?? '—', color: 'text-yellow-400' },
          { label: 'This Week', value: stats?.thisWeek ?? '—', color: 'text-blue-400' },
        ].map((card) => (
          <div
            key={card.label}
            onClick={card.onClick}
            className={`bg-gray-900 border border-gray-800 rounded-lg p-4 ${card.onClick ? 'cursor-pointer hover:border-gray-600' : ''}`}
          >
            <div className={`text-2xl font-bold ${card.color}`}>{card.value}</div>
            <div className="text-xs text-gray-500 mt-1">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Daily chart */}
      {stats?.daily?.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-lg p-4">
          <div className="text-sm font-medium text-gray-400 mb-3">Events — Last 7 Days</div>
          <div className="flex items-end gap-1 h-24">
            {stats.daily.map((d) => (
              <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-red-500/60 rounded-t hover:bg-red-400 transition-colors"
                  style={{ height: `${Math.round((d.count / maxDaily) * 80)}px` }}
                  title={`${d.day}: ${d.count} events`}
                />
                <div className="text-xs text-gray-600 rotate-0 truncate w-full text-center">{d.day?.slice(5)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SDK snippet */}
      <div className="mt-6 bg-gray-900 border border-gray-800 rounded-lg p-4">
        <div className="text-sm font-medium text-gray-400 mb-2">SDK Setup</div>
        <pre className="text-xs text-gray-300 bg-gray-800 rounded p-3 overflow-x-auto">{`// Browser
<script src="/sdk/error-lens-sdk.js"></script>
<script>
  ErrorLens.init({ dsn: '${project.dsn}' });
</script>

// Node.js
const ErrorLens = require('./sdk/error-lens-sdk');
ErrorLens.init({ dsn: '${project.dsn}' });`}</pre>
      </div>
    </div>
  );
}
