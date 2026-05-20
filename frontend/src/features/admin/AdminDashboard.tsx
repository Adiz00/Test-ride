import { useMemo, useState } from 'react';
import { useGetAdminRidesQuery, useGetAdminStatsQuery } from '../../api';

const statuses = ['all', 'requested', 'accepted', 'in-progress', 'completed', 'cancelled'] as const;

function statusBadge(status: string) {
  const color = {
    requested: 'badge-gray',
    accepted: 'badge-blue',
    'in-progress': 'badge-green',
    completed: 'badge-teal',
    cancelled: 'badge-red',
  }[status] ?? 'badge-gray';

  return <span className={`badge ${color}`}>{status}</span>;
}

export default function AdminDashboard() {
  const [statusFilter, setStatusFilter] = useState<'all' | string>('all');
  const [page, setPage] = useState(1);
  const statsQuery = useGetAdminStatsQuery();
  const ridesQuery = useGetAdminRidesQuery({ page: 1, limit: 100 });

  const rides = ridesQuery.data?.data ?? [];
  const filteredRides = useMemo(() => {
    return statusFilter === 'all' ? rides : rides.filter((ride) => ride.status === statusFilter);
  }, [rides, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredRides.length / 10));
  const pageItems = filteredRides.slice((page - 1) * 10, page * 10);

  const activeCount = statsQuery.data?.ridesPerStatus?.['in-progress'] ?? 0;
  const cancelledCount = statsQuery.data?.ridesPerStatus?.['cancelled'] ?? 0;

  if (statsQuery.isLoading || ridesQuery.isLoading) {
    return (
      <div className="page-shell">
        <div className="skeleton-card-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
        <div className="skeleton-table" />
      </div>
    );
  }

  return (
    <div className="page-shell">
      <header className="page-header">
        <h1>Admin Dashboard</h1>
      </header>

      <div className="card-grid">
        <div className="metric-card">
          <div className="metric-label">Total Rides</div>
          <div className="metric-value">{statsQuery.data?.totalRides ?? 0}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Avg Fare</div>
          <div className="metric-value">${statsQuery.data?.avgFare.toFixed(2) ?? '0.00'}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Active Rides</div>
          <div className="metric-value">{activeCount}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Cancelled Rides</div>
          <div className="metric-value">{cancelledCount}</div>
        </div>
      </div>

      <section className="table-shell">
        <div className="table-header-row">
          <div>
            <label className="dropdown-label" htmlFor="statusFilter">
              Filter by status
            </label>
            <select id="statusFilter" value={statusFilter} onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value === 'all' ? 'All statuses' : value}
                </option>
              ))}
            </select>
          </div>
          <div className="pagination-controls">
            <button onClick={() => setPage((prev) => Math.max(prev - 1, 1))} disabled={page <= 1}>
              Previous
            </button>
            <span>
              Page {page} / {pageCount}
            </span>
            <button onClick={() => setPage((prev) => Math.min(prev + 1, pageCount))} disabled={page >= pageCount}>
              Next
            </button>
          </div>
        </div>

        <table className="rides-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Passenger</th>
              <th>Driver</th>
              <th>Status</th>
              <th>Fare</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((ride) => (
              <tr key={ride._id}>
                <td>{ride._id.slice(-8)}</td>
                <td>{ride.passenger?.name ?? 'Unknown'}</td>
                <td>{ride.driver?.name ?? 'Unassigned'}</td>
                <td>{statusBadge(ride.status)}</td>
                <td>${ride.fare.toFixed(2)}</td>
                <td>{new Date(ride.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
