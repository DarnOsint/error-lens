import React, { useState, useEffect } from 'react';
import { api } from '../api.js';

function relTime(ts) {
  const d = Date.now() - new Date(ts).getTime();
  if (d < 60000)    return `${Math.floor(d/1000)}s ago`;
  if (d < 3600000)  return `${Math.floor(d/60000)}m ago`;
  if (d < 86400000) return `${Math.floor(d/3600000)}h ago`;
  return new Date(ts).toLocaleDateString();
}

export default function ErrorGroups({ project, resolved, onSelect }) {
  const [groups, setGroups]   = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.getGroups(project.id, { resolved: resolved ? '1' : '0' })
      .then((g) => { setGroups(g); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, [project.id, resolved]);

  const resolve = async (e, g) => {
    e.stopPropagation();
    await api.resolveGroup(g.id);
    setGroups((prev) => prev.filter((x) => x.id !== g.id));
  };

  const del = async (e, g) => {
    e.stopPropagation();
    if (!confirm('Delete this issue group?')) return;
    await api.deleteGroup(g.id);
    setGroups((prev) => prev.filter((x) => x.id !== g.id));
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 sticky top-0 bg-gray-950">
        <h2 className="font-bold text-sm">{resolved ? '✅ Resolved Issues' : '🔴 Open Issues'}</h2>
        <button onClick={load} className="text-xs text-gray-500 hover:text-gray-300">↺ Refresh</button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-32 text-gray-500 text-sm">Loading...</div>
      ) : !groups.length ? (
        <div className="flex items-center justify-center h-32 text-gray-600 text-sm">
          {resolved ? 'No resolved issues' : '🎉 No open issues!'}
        </div>
      ) : (
        groups.map((g) => (
          <div
            key={g.id}
            onClick={() => onSelect(g)}
            className="flex items-start gap-3 px-6 py-3 border-b border-gray-800/50 hover:bg-gray-900 cursor-pointer group"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-red-400 shrink-0">{g.type}</span>
                <span className="text-sm text-gray-200 truncate">{g.message}</span>
              </div>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs text-gray-600">last seen {relTime(g.last_seen)}</span>
                <span className="text-xs text-gray-600">first seen {relTime(g.first_seen)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="bg-gray-800 text-gray-300 text-xs px-2 py-0.5 rounded-full">{g.count}×</span>
              {!resolved && (
                <button
                  onClick={(e) => resolve(e, g)}
                  className="text-xs text-gray-600 hover:text-green-400 opacity-0 group-hover:opacity-100 px-1"
                  title="Resolve"
                >✓</button>
              )}
              <button
                onClick={(e) => del(e, g)}
                className="text-xs text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 px-1"
                title="Delete"
              >✕</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
