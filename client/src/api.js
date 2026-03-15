const BASE = '/api';

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export const api = {
  getProjects:       ()         => req('/projects'),
  createProject:     (name)     => req('/projects', { method: 'POST', body: { name } }),
  getProject:        (id)       => req(`/projects/${id}`),
  getGroups:         (pid, q)   => req(`/projects/${pid}/groups?${new URLSearchParams(q)}`),
  getGroupEvents:    (gid)      => req(`/groups/${gid}/events`),
  resolveGroup:      (gid)      => req(`/groups/${gid}/resolve`, { method: 'POST' }),
  unresolveGroup:    (gid)      => req(`/groups/${gid}/unresolve`, { method: 'POST' }),
  deleteGroup:       (gid)      => req(`/groups/${gid}`, { method: 'DELETE' }),
  getStats:          (pid)      => req(`/projects/${pid}/stats`),
};
