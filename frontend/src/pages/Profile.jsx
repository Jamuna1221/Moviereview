import React, { useEffect, useMemo, useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { movieAPI, watchlistAPI } from '../services/api';
import './Profile.css';

const chip = (text) => (
  <span className="chip">{text}</span>
);

const StatusBadge = ({ status }) => {
  const label = status.replaceAll('_', ' ');
  const colors = {
    want_to_watch: '#6c5ce7',
    watching: '#00b894',
    watched: '#0984e3',
  };
  return (
    <span style={{
      background: colors[status] + '22', color: colors[status], padding: '4px 8px',
      borderRadius: 8, fontSize: 12, border: `1px solid ${colors[status]}44`,
    }}>{label}</span>
  );
};

const ProgressBar = ({ value }) => (
  <div style={{ width: 160 }}>
    <div style={{ height: 8, background: '#eee', borderRadius: 999 }}>
      <div style={{ width: `${value}%`, height: 8, background: '#6c5ce7', borderRadius: 999 }} />
    </div>
    <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>{value}%</div>
  </div>
);

const Profile = () => {
  const { user } = useContext(AuthContext);
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ total: 0, by_status: {} });
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, statsRes, myReviews] = await Promise.all([
        watchlistAPI.list(),
        watchlistAPI.stats(),
        movieAPI.getMyReviews(),
      ]);
      const base = listRes.data;
      const enriched = await Promise.allSettled(
        base.slice(0, 12).map(async (it) => {
          try {
            const d = await movieAPI.getMovieDetails(it.movie_id);
            const poster = d.data?.poster_path ? `https://image.tmdb.org/t/p/w185${d.data.poster_path}` : null;
            return { ...it, poster };
          } catch { return it; }
        })
      );
      const withPosters = base.map((it, i) => enriched[i]?.value || it);
      setItems(withPosters);
      setStats(statsRes.data);
      setReviews((myReviews.data || []).slice(0, 5));
    } catch (e) {
      setError(e.response?.data?.error || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    await watchlistAPI.remove(id);
    setItems(items.filter((i) => i.id !== id));
  };

  const setStatus = async (id, status) => {
    await watchlistAPI.setStatus(id, status);
    load();
  };

  const setProgress = async (id, progress) => {
    await watchlistAPI.setProgress(id, progress);
    load();
  };

  const filtered = useMemo(() => {
    return items.filter((i) =>
      (tab === 'all' || i.status === tab) &&
      i.movie_title.toLowerCase().includes(q.toLowerCase())
    );
  }, [items, q, tab]);

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="avatar-circle">{(user?.username || '?').slice(0,1).toUpperCase()}</div>
        <div className="header-info">
          <h2 className="profile-name">{user?.username || 'Your Profile'}</h2>
          <div className="chips">
            {chip(`⭐ Watchlist: ${stats.total}`)}
            {chip(`▶️ Watching: ${stats.by_status?.watching || 0}`)}
            {chip(`✅ Watched: ${stats.by_status?.watched || 0}`)}
            {chip(`⏳ Want: ${stats.by_status?.want_to_watch || 0}`)}
          </div>
        </div>
        <input className="profile-search" placeholder="🔍 Search your watchlist or add new..." value={q} onChange={(e)=>setQ(e.target.value)} />
      </div>

      {error && <div className="error-message">{error}</div>}
      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <>
          <div className="filters">
            <button className={`pill ${tab==='all'?'active':''}`} onClick={()=>setTab('all')}>🎞️ All</button>
            <button className={`pill ${tab==='want_to_watch'?'active':''}`} onClick={()=>setTab('want_to_watch')}>⏳ Want</button>
            <button className={`pill ${tab==='watching'?'active':''}`} onClick={()=>setTab('watching')}>▶️ Watching</button>
            <button className={`pill ${tab==='watched'?'active':''}`} onClick={()=>setTab('watched')}>✅ Watched</button>
          </div>

          {filtered.length === 0 ? (
            <div className="empty">No items match. Add movies from Home/Trending.</div>
          ) : (
            <div className="poster-grid">
              {filtered.map((it) => (
                <div className="poster-card" key={it.id}>
                  {it.poster ? (
                    <img className="poster-img" src={it.poster} alt={it.movie_title} />
                  ) : (
                    <div className="poster-placeholder">No Image</div>
                  )}
                  <div className="overlay">
                    <div className="ov-top">
                      <div className="ov-title">{it.movie_title}</div>
                      <span className={`status-pill ${it.status}`}>{it.status.replaceAll('_',' ')}</span>
                    </div>
                    <div className="ov-actions">
                      <input type="range" min="0" max="100" value={it.progress} onChange={(e)=>setProgress(it.id, Number(e.target.value))} />
                      <div className="btn-row">
                        <button onClick={()=>setStatus(it.id,'want_to_watch')}>Want</button>
                        <button onClick={()=>setStatus(it.id,'watching')}>Watching</button>
                        <button onClick={()=>setStatus(it.id,'watched')}>Watched</button>
                        <button className="danger" onClick={()=>remove(it.id)}>Remove</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Profile;