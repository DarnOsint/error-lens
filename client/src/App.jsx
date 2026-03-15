import React, { useState, useEffect } from 'react';
import { api } from './api.js';
import Dashboard from './components/Dashboard.jsx';
import ErrorGroups from './components/ErrorGroups.jsx';
import EventDetail from './components/EventDetail.jsx';

export default function App() {
  const [projects, setProjects]     = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [view, setView]             = useState('dashboard'); // dashboard | issues | resolved
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [loading, setLoading]       = useState(true);
  const [newProjectName, setNewProjectName] = useState('');
  const [showNewProject, setShowNewProject] = useState(false);

  useEffect(() => {
    api.getProjects().then((ps) => {
      setProjects(ps);
      if (ps.length) setActiveProject(ps[0]);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const createProject = async () => {
    if (!newProjectName.trim()) return;
    const p = await api.createProject(newProjectName.trim());
    setProjects((prev) => [p, ...prev]);
    setActiveProject(p);
    setNewProjectName('');
    setShowNewProject(false);
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center text-gray-500">Loading...</div>
  );

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col bg-gray-900 border-r border-gray-800">
        <div className="p-3 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <span className="text-red-400 text-lg">🔍</span>
            <span className="font-bold text-sm text-gray-100">Error Lens</span>
          </div>
        </div>

        {/* Project selector */}
        <div className="p-2 border-b border-gray-800">
          <div className="text-xs text-gray-500 px-1 mb-1 uppercase tracking-wider">Projects</div>
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => { setActiveProject(p); setView('dashboard'); setSelectedGroup(null); }}
              className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors ${
                activeProject?.id === p.id ? 'bg-red-900/30 text-red-400' : 'text-gray-400 hover:bg-gray-800'
              }`}
            >
              {p.name}
            </button>
          ))}
          {showNewProject ? (
            <div className="mt-1 flex gap-1">
              <input
                autoFocus
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') createProject(); if (e.key === 'Escape') setShowNewProject(false); }}
                placeholder="Project name"
                className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs focus:outline-none focus:border-red-500"
              />
              <button onClick={createProject} className="text-xs bg-red-600 hover:bg-red-500 text-white px-2 rounded">+</button>
            </div>
          ) : (
            <button
              onClick={() => setShowNewProject(true)}
              className="w-full text-left px-2 py-1 text-xs text-gray-600 hover:text-gray-400 mt-1"
            >
              + New project
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="p-2 flex-1">
          {[
            { id: 'dashboard', label: '📊 Dashboard' },
            { id: 'issues',    label: '🔴 Issues' },
            { id: 'resolved',  label: '✅ Resolved' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => { setView(item.id); setSelectedGroup(null); }}
              className={`w-full text-left px-2 py-1.5 text-xs rounded transition-colors ${
                view === item.id ? 'bg-gray-700 text-white' : 'text-gray-400 hover:bg-gray-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-2 border-t border-gray-800 text-xs text-gray-700 text-center">
          💖 SOL: DScse4...Gmp
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {!activeProject ? (
          <div className="flex-1 flex items-center justify-center text-gray-600">
            <div className="text-center">
              <div className="text-4xl mb-3">🔍</div>
              <div>Create a project to get started</div>
            </div>
          </div>
        ) : selectedGroup ? (
          <EventDetail
            group={selectedGroup}
            onBack={() => setSelectedGroup(null)}
            onResolve={async () => {
              await api.resolveGroup(selectedGroup.id);
              setSelectedGroup(null);
            }}
          />
        ) : view === 'dashboard' ? (
          <Dashboard project={activeProject} onViewIssues={() => setView('issues')} />
        ) : (
          <ErrorGroups
            project={activeProject}
            resolved={view === 'resolved'}
            onSelect={setSelectedGroup}
          />
        )}
      </main>
    </div>
  );
}
