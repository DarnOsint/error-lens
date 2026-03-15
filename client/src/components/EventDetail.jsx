import React, { useState, useEffect } from 'react';
import { api } from '../api.js';

export default function EventDetail({ group, onBack, onResolve }) {
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.getGroupEvents(group.id).then((evts) => {
      setEvents(evts);
      if (evts.length) setSelected(evts[0]);
    });
  }, [group.id]);

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-gray-800 flex-shrink-0">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-300 text-sm">← Back</button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-red-400 font-mono shrink-0">{group.type}</span>
            <span className="text-sm font-medium text-gray-200 truncate">{group.message}</span>
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {group.count} occurrence{group.count !== 1 ? 's' : ''} • first seen {new Date(group.first_seen).toLocaleString()} • last seen {new Date(group.last_seen).toLocaleString()}
          </div>
        </div>
        {!group.resolved && (
          <button
            onClick={onResolve}
            className="text-xs bg-green-700 hover:bg-green-600 text-white px-3 py-1.5 rounded font-medium shrink-0"
          >
            ✓ Resolve
          </button>
        )}
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Events list */}
        <div className="w-64 flex-shrink-0 border-r border-gray-800 overflow-y-auto">
          <div className="px-3 py-2 text-xs text-gray-500 border-b border-gray-800">Occurrences ({events.length})</div>
          {events.map((evt, i) => (
            <div
              key={evt.id}
              onClick={() => setSelected(evt)}
              className={`px-3 py-2 border-b border-gray-800/50 cursor-pointer hover:bg-gray-800 ${selected?.id === evt.id ? 'bg-gray-800' : ''}`}
            >
              <div className="text-xs text-gray-400">{new Date(evt.timestamp).toLocaleString()}</div>
              <div className="text-xs text-gray-600 truncate mt-0.5">{evt.url || 'No URL'}</div>
            </div>
          ))}
        </div>

        {/* Event detail */}
        <div className="flex-1 overflow-auto p-4">
          {selected && (
            <div className="space-y-4">
              {selected.stack && (
                <div>
                  <div className="text-xs font-medium text-gray-400 mb-2">Stack Trace</div>
                  <pre className="bg-gray-900 border border-gray-800 rounded p-3 text-xs text-gray-300 overflow-x-auto">{selected.stack}</pre>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                {[
                  ['Level', selected.level],
                  ['URL', selected.url],
                  ['User Agent', selected.user_agent],
                  ['Timestamp', new Date(selected.timestamp).toLocaleString()],
                ].filter(([,v]) => v).map(([k, v]) => (
                  <div key={k} className="bg-gray-900 border border-gray-800 rounded p-3">
                    <div className="text-xs text-gray-500 mb-1">{k}</div>
                    <div className="text-xs text-gray-300 break-all">{v}</div>
                  </div>
                ))}
              </div>
              {selected.context && (
                <div>
                  <div className="text-xs font-medium text-gray-400 mb-2">Context</div>
                  <pre className="bg-gray-900 border border-gray-800 rounded p-3 text-xs text-gray-300">{JSON.stringify(JSON.parse(selected.context || '{}'), null, 2)}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
