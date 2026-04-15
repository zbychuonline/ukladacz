import React, { useState } from 'react';

const Sidebar = ({ tasks, onAddTask, onRemoveTask, onGenerate }) => {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState(30);
  const [priority, setPriority] = useState(2);
  const [isFixed, setIsFixed] = useState(false);
  const [fixedTime, setFixedTime] = useState('09:00');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddTask({ 
      name, 
      duration: parseInt(duration), 
      priority: parseInt(priority),
      isFixed,
      fixedTime: isFixed ? fixedTime : null
    });
    setName('');
  };

  return (
    <aside className="sidebar">
      <header className="sidebar-header">
        <h1 className="logo">UKŁADACZ</h1>
        <p className="tagline">React MVP v1.0</p>
      </header>

      <section className="task-input-section">
        <h2>Dodaj Zadanie</h2>
        <form onSubmit={handleSubmit} className="task-form">
          <div className="input-group">
            <label>Co jest do zrobienia?</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              placeholder="np. Nauka Reacta" 
              required 
            />
          </div>
          
          <div className="input-group">
            <label>Czas trwania (minuty)</label>
            <input 
              type="number" 
              value={duration} 
              onChange={(e) => setDuration(e.target.value)} 
              step="15" 
              min="15" 
              required 
            />
          </div>

          <div className="input-group">
            <label>Priorytet</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="1">Niski</option>
              <option value="2">Średni</option>
              <option value="3">Wysoki</option>
            </select>
          </div>

          <div className="input-row">
            <label className="checkbox-label">
              <input 
                type="checkbox" 
                checked={isFixed} 
                onChange={(e) => setIsFixed(e.target.checked)} 
              />
              Sztywna godzina?
            </label>
            {isFixed && (
              <input 
                type="time" 
                value={fixedTime} 
                onChange={(e) => setFixedTime(e.target.value)}
                className="time-input"
              />
            )}
          </div>

          <button type="submit" className="btn-primary">Dodaj do listy</button>
        </form>
      </section>

      <section className="tasks-list-section">
        <h3>Twoja Lista ({tasks.length})</h3>
        <div className="pending-tasks-list">
          {tasks.map(task => (
            <div key={task.id} className="task-item">
              <div>
                <strong>{task.name}</strong>
                <span className="task-meta"> ({task.duration} min)</span>
              </div>
              <button 
                onClick={() => onRemoveTask(task.id)} 
                className="btn-delete"
              >✕</button>
            </div>
          ))}
        </div>
      </section>

      <footer className="sidebar-footer">
        <button onClick={onGenerate} className="btn-generate">✨ Wygeneruj Plan</button>
      </footer>

      <style>{`
        .sidebar {
          width: var(--sidebar-width);
          background-color: var(--bg-sidebar);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          padding: 2rem;
          height: 100vh;
        }
        .sidebar-header { margin-bottom: 2rem; }
        .logo { font-size: 1.5rem; color: var(--primary); }
        .tagline { font-size: 0.75rem; color: var(--text-muted); }
        .task-input-section h2 { font-size: 1.1rem; margin-bottom: 1.5rem; }
        .task-form { display: flex; flex-direction: column; gap: 1.25rem; }
        .input-group { display: flex; flex-direction: column; gap: 0.5rem; }
        .input-group label { font-size: 0.85rem; font-weight: 500; color: var(--text-muted); }
        .input-group input, .input-group select {
          padding: 0.75rem;
          border: 1px solid var(--border);
          background-color: var(--bg-main);
          color: var(--text-main);
          border-radius: 12px;
          font-size: 0.95rem;
        }
        .input-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          margin-bottom: 0.5rem;
        }
        .checkbox-label {
          font-size: 0.85rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
        }
        .time-input {
          padding: 0.5rem;
          border-radius: 8px;
          border: 1px solid var(--border);
          background-color: var(--bg-main);
          color: var(--text-main);
          width: 100px;
        }
        .btn-primary {
          background-color: var(--primary);
          color: white;
          padding: 0.75rem;
          border: none;
          border-radius: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .tasks-list-section { margin-top: 2rem; flex-grow: 1; overflow-y: auto; }
        .task-item {
          padding: 0.75rem;
          background: var(--bg-main);
          border: 1px solid var(--border);
          border-radius: 10px;
          font-size: 0.9rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 0.5rem;
        }
        .task-meta { color: var(--text-muted); font-size: 0.8rem; }
        .btn-delete { background: none; border: none; color: var(--danger); cursor: pointer; }
        .btn-generate {
          width: 100%;
          padding: 1rem;
          background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
          color: white;
          border: none;
          border-radius: 14px;
          font-weight: 700;
          box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
          cursor: pointer;
        }
      `}</style>
    </aside>
  );
};

export default Sidebar;
