import React, { useMemo } from 'react';
import { PROJECTS } from '../../data.js';
import { useApi } from '../../api';

const FILTERS = [
  { key: 'all',              label: `All (${PROJECTS.length})` },
  { key: 'Renewable Energy', label: 'Renewable Energy' },
  { key: 'Adaptation',       label: 'Adaptation' },
  { key: 'Forests',          label: 'Forests & Land' },
  { key: 'Water',            label: 'Water & WASH' },
  { key: 'Urban',            label: 'Urban Resilience' },
];

const COUNTRY_CHIPS = ['All', ...[...new Set(PROJECTS.map((p) => p.country))].sort()];

const STATUS_CLASS = {
  active:    'badge-green',
  delayed:   'badge-red',
  review:    'badge-amber',
  completed: 'badge-blue',
};

function localFilter(filter) {
  if (!filter || filter === 'all') return PROJECTS;
  return PROJECTS.filter(p =>
    p.sector.toLowerCase().includes(filter.toLowerCase()) ||
    p.title.toLowerCase().includes(filter.toLowerCase())
  );
}

export default function Projects({ filter = 'all', country = '', onFilter, onCountry, openBot }) {
  const sector = filter || 'all';
  const { data: apiRows } = useApi(`/api/projects?filter=${encodeURIComponent(sector)}`, localFilter(sector));
  const rows = useMemo(() => {
    if (!country) return apiRows;
    return apiRows.filter((p) => p.country === country);
  }, [apiRows, country]);

  return (
    <div>
      <div className="page-header">
        <h1>Projects</h1>
        <p>10 seed projects — filterable by sector, status, donor, and country</p>
      </div>

      <div className="filter-bar">
        {FILTERS.map(f => (
          <button
            type="button"
            key={f.key}
            className={`filter-chip${sector === f.key ? ' on' : ''}`}
            onClick={() => onFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="filter-bar">
        {COUNTRY_CHIPS.map((name) => {
          const key = name === 'All' ? '' : name;
          const on = (country || '') === key;
          return (
            <button
              type="button"
              key={name}
              className={`filter-chip${on ? ' on' : ''}`}
              onClick={() => onCountry(key)}
            >
              {name}
            </button>
          );
        })}
      </div>

      <div className="card g-full">
        <table className="data-table">
          <thead>
            <tr>
              <th>IATI ID</th>
              <th>Project</th>
              <th>Country</th>
              <th>Donor</th>
              <th>Committed</th>
              <th>Progress</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(p => (
              <tr
                key={p.id}
                className="click-row"
                onClick={() => openBot(`Tell me about project ${p.id} ${p.title}`)}
              >
                <td><span className="mono">{p.id}</span></td>
                <td style={{ fontWeight: 500 }}>{p.title}</td>
                <td>{p.country}</td>
                <td>{p.donor}</td>
                <td style={{ fontWeight: 500, color: 'var(--green)' }}>{p.amt}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div className="prog-wrap" style={{ width: 52 }}>
                      <div
                        className={`prog-fill${p.prog < 40 ? ' danger' : p.prog < 70 ? ' warn' : ''}`}
                        style={{ width: `${p.prog}%` }}
                      ></div>
                    </div>
                    <span style={{ fontSize: 11, color: 'var(--ink4)' }}>{p.prog}%</span>
                  </div>
                </td>
                <td>
                  <span className={`badge ${STATUS_CLASS[p.status] || 'badge-gray'}`}>{p.status}</span>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} style={{ color: 'var(--ink4)', padding: '18px 0' }}>
                  No seed projects match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
