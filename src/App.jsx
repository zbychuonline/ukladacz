import React, { useState, useEffect, useRef } from 'react';
import { toPng } from 'html-to-image';
import Sidebar from './components/Sidebar';

const START_HOUR = 8;
const END_HOUR = 22;
const HOUR_HEIGHT = 80;

function App() {
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem('ukladacz_tasks');
    return saved ? JSON.parse(saved) : [];
  });
  const [schedule, setSchedule] = useState([]);
  const [now, setNow] = useState(new Date());
  const [isDark, setIsDark] = useState(false);
  const [draggingTask, setDraggingTask] = useState(null);
  const timelineRef = useRef(null);

  useEffect(() => {
    if (isDark) document.body.classList.add('dark');
    else document.body.classList.remove('dark');
  }, [isDark]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('ukladacz_tasks', JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (task) => {
    setTasks([...tasks, { ...task, id: Date.now() }]);
  };

  const removeTask = (id) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const generateSchedule = () => {
    if (tasks.length === 0) return;

    // 1. Separate fixed and flexible tasks
    const fixedTasks = tasks.filter(t => t.isFixed).map(t => {
      const [h, m] = t.fixedTime.split(':').map(Number);
      const startTotal = h * 60 + m;
      const endTotal = startTotal + t.duration;
      return { ...t, startHour: h, startMin: m, endHour: Math.floor(endTotal / 60), endMin: endTotal % 60, startTotal, endTotal };
    });

    const flexibleTasks = tasks.filter(t => !t.isFixed).sort((a, b) => b.priority - a.priority);

    let newSchedule = [...fixedTasks];

    // 2. Fit flexible tasks into gaps
    flexibleTasks.forEach(task => {
      let candidateStart = START_HOUR * 60;
      let placed = false;

      while (candidateStart + task.duration <= END_HOUR * 60 && !placed) {
        const candidateEnd = candidateStart + task.duration;
        
        // Check for collision with any already scheduled task
        const collision = newSchedule.find(s => 
          (candidateStart < s.endTotal && candidateEnd > s.startTotal)
        );

        if (!collision) {
          const h = Math.floor(candidateStart / 60);
          const m = candidateStart % 60;
          const eh = Math.floor(candidateEnd / 60);
          const em = candidateEnd % 60;

          newSchedule.push({
            ...task,
            startHour: h,
            startMin: m,
            endHour: eh,
            endMin: em,
            startTotal: candidateStart,
            endTotal: candidateEnd
          });
          placed = true;
        } else {
          // Move cursor to after the collision
          candidateStart = collision.endTotal + 5; // 5 min buffer
        }
      }
    });

    setSchedule(newSchedule.sort((a, b) => a.startTotal - b.startTotal));
  };

  const clearAll = () => {
    if (window.confirm('Wyczyścić wszystko?')) {
      setTasks([]);
      setSchedule([]);
    }
  };

  const handleDragStart = (e, task) => {
    setDraggingTask({
      id: task.id,
      initialY: e.clientY,
      initialStartTotal: task.startTotal
    });
  };

  const handleMouseMove = (e) => {
    if (!draggingTask) return;
    
    const deltaY = e.clientY - draggingTask.initialY;
    const deltaMinutes = Math.round((deltaY / HOUR_HEIGHT) * 60 / 5) * 5; // Snap to 5 min
    
    const newStartTotal = draggingTask.initialStartTotal + deltaMinutes;
    const newEndTotal = newStartTotal + schedule.find(s => s.id === draggingTask.id).duration;

    if (newStartTotal >= START_HOUR * 60 && newEndTotal <= END_HOUR * 60) {
      setSchedule(prev => prev.map(s => {
        if (s.id === draggingTask.id) {
          const h = Math.floor(newStartTotal / 60);
          const m = newStartTotal % 60;
          const eh = Math.floor(newEndTotal / 60);
          const em = newEndTotal % 60;
          return { ...s, startHour: h, startMin: m, endHour: eh, endMin: em, startTotal: newStartTotal, endTotal: newEndTotal };
        }
        return s;
      }));
    }
  };

  const handleMouseUp = () => {
    setDraggingTask(null);
  };

  const exportAsImage = () => {
    if (timelineRef.current === null) return;
    
    toPng(timelineRef.current, { cacheBust: true, backgroundColor: isDark ? '#0f172a' : '#f8fafc' })
      .then((dataUrl) => {
        const link = document.createElement('a');
        link.download = `plan-dnia-${new Date().toISOString().split('T')[0]}.png`;
        link.href = dataUrl;
        link.click();
      })
      .catch((err) => {
        console.error('Export failed', err);
      });
  };

  const calculateProgress = () => {
    const startTotal = START_HOUR * 60;
    const endTotal = END_HOUR * 60;
    const currentTotal = now.getHours() * 60 + now.getMinutes();
    
    if (currentTotal < startTotal) return 0;
    if (currentTotal > endTotal) return 100;
    
    return ((currentTotal - startTotal) / (endTotal - startTotal)) * 100;
  };

  const formatTime = (h, m) => `${h}:${m.toString().padStart(2, '0')}`;

  const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);

  return (
    <div className="app-container">
      <Sidebar 
        tasks={tasks} 
        onAddTask={addTask} 
        onRemoveTask={removeTask} 
        onGenerate={generateSchedule} 
      />

      <main className="main-view">
        <header className="view-header">
          <div className="header-info">
            <h2>Plan na dziś</h2>
            <p>{schedule.length > 0 ? `Ułożono ${schedule.length} zadań.` : 'Wpisz zadania i wygeneruj plan.'}</p>
          </div>
          <div className="header-actions">
            <button
              onClick={exportAsImage}
              className="btn-secondary"
              style={{ marginRight: '1rem' }}
            >
              📸 Eksport
            </button>
            <button 
              onClick={() => setIsDark(!isDark)} 
              className="btn-secondary"
              style={{ marginRight: '1rem' }}
            >
              {isDark ? '☀️' : '🌙'}
            </button>
            <button onClick={clearAll} className="btn-secondary">Wyczyść</button>
          </div>
        </header>

        <div className="progress-bar-container">
          <div 
            className="progress-fill" 
            style={{ width: `${calculateProgress()}%` }}
          ></div>
        </div>

        <div 
          className="timeline-container"
          ref={timelineRef}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        >
          <div className="timeline">
            {hours.map(h => (
              <div key={h} className="time-slot">
                <div className="time-label">{h}:00</div>
              </div>
            ))}
          </div>

          <div className="schedule-overlay">
            {/* Current Time Indicator */}
            {(() => {
              const currentTotal = now.getHours() * 60 + now.getMinutes();
              if (currentTotal >= START_HOUR * 60 && currentTotal <= END_HOUR * 60) {
                const top = ((currentTotal - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                return (
                  <div className="time-indicator" style={{ top: `${top}px` }}>
                    <div className="time-dot"></div>
                  </div>
                );
              }
              return null;
            })()}

            {schedule.map(item => {
              const minutesFromStart = (item.startHour - START_HOUR) * 60 + item.startMin;
              const top = (minutesFromStart / 60) * HOUR_HEIGHT;
              const height = (item.duration / 60) * HOUR_HEIGHT;

              return (
                <div 
                  key={item.id} 
                  className={`scheduled-task priority-${item.priority}`}
                  style={{ 
                    top: `${top}px`, 
                    height: `${height}px`,
                    cursor: 'grab',
                    opacity: draggingTask?.id === item.id ? 0.7 : 1,
                    transition: draggingTask?.id === item.id ? 'none' : 'all 0.2s',
                    zIndex: draggingTask?.id === item.id ? 100 : 1
                  }}
                  onMouseDown={(e) => handleDragStart(e, item)}
                >
                  <h4>{item.name}</h4>
                  <p>{formatTime(item.startHour, item.startMin)} - {formatTime(item.endHour, item.endMin)}</p>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <style>{`
        .app-container { display: flex; height: 100vh; width: 100vw; }
        .main-view { flex-grow: 1; display: flex; flex-direction: column; position: relative; overflow: hidden; }
        .view-header {
          height: var(--header-height);
          padding: 0 3rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          background-color: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(10px);
          border-bottom: 1px solid var(--border);
          z-index: 5;
        }
        .header-info h2 { font-size: 1.5rem; }
        .header-info p { color: var(--text-muted); font-size: 0.9rem; }
        .btn-secondary {
          padding: 0.5rem 1rem;
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-muted);
          border-radius: 8px;
          cursor: pointer;
        }
        .timeline-container {
          flex-grow: 1;
          overflow-y: auto;
          padding: 2rem 3rem;
          position: relative;
          background-image: linear-gradient(var(--border) 1px, transparent 1px);
          background-size: 100% var(--hour-height);
        }
        .time-slot { height: var(--hour-height); display: flex; align-items: flex-start; padding-top: 0.5rem; }
        .time-label { width: 60px; font-size: 0.75rem; font-weight: 600; color: var(--text-muted); text-align: right; padding-right: 1rem; }
        .schedule-overlay { position: absolute; top: 2rem; left: calc(3rem + 60px); right: 3rem; bottom: 2rem; pointer-events: none; }
        .scheduled-task {
          position: absolute;
          left: 0;
          right: 0;
          background: white;
          border-left: 4px solid var(--primary);
          border-radius: 8px;
          padding: 0.75rem 1rem;
          box-shadow: var(--shadow-md);
          pointer-events: auto;
          overflow: hidden;
        }
        .scheduled-task h4 { font-size: 0.95rem; font-weight: 600; }
        .scheduled-task p { font-size: 0.8rem; color: var(--text-muted); }

        .time-indicator {
          position: absolute;
          left: -4px;
          right: -4px;
          height: 2px;
          background: #ef4444;
          z-index: 30;
          pointer-events: none;
        }
        .time-dot {
          position: absolute;
          left: -8px;
          top: -3px;
          width: 8px;
          height: 8px;
          background: #ef4444;
          border-radius: 50%;
          box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
        }

        .progress-bar-container {
          height: 4px;
          background: var(--border);
          width: 100%;
          position: relative;
        }
        .progress-fill {
          height: 100%;
          background: var(--primary);
          transition: width 0.5s ease-out;
          box-shadow: 0 0 10px var(--primary-light);
        }

        @media print {
          .sidebar, .header-actions, .progress-bar-container { display: none; }
          .main-view { width: 100%; height: auto; overflow: visible; }
          .timeline-container { overflow: visible; }
        }
      `}</style>
    </div>
  );
}

export default App;
