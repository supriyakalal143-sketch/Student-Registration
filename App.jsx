// frontend/src/App.jsx
import { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://localhost:5000';

export default function App() {
  const [habits, setHabits] = useState([]);
  const [checkinsByHabit, setCheckinsByHabit] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [newHabitName, setNewHabitName] = useState('');

  const getLocalYYYYMMDD = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const refreshAll = async () => {
    try {
      const res = await fetch(`${API_URL}/habits`);
      if (!res.ok) throw new Error('Failed to fetch habits');
      const habitsData = await res.json();
      
      // Safety fallback to array
      const safeHabits = Array.isArray(habitsData) ? habitsData : [];
      setHabits(safeHabits);

      const checkinsObj = {};
      await Promise.all(
        safeHabits.map(async (habit) => {
          if (!habit || !habit.id) return;
          try {
            const cRes = await fetch(`${API_URL}/habits/${habit.id}/checkins`);
            if (cRes.ok) {
              const cData = await cRes.json();
              checkinsObj[habit.id] = Array.isArray(cData) ? cData : [];
            }
          } catch (err) {
            console.error(`Error fetching checkins for habit ${habit.id}:`, err);
            checkinsObj[habit.id] = [];
          }
        })
      );
      setCheckinsByHabit(checkinsObj);
    } catch (error) {
      console.error('Data loading error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const handleAddHabit = async (e) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    try {
      const res = await fetch(`${API_URL}/habits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newHabitName.trim() }),
      });
      if (res.ok) {
        setNewHabitName('');
        await refreshAll();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleCheckIn = async (habitId) => {
    try {
      const res = await fetch(`${API_URL}/habits/${habitId}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        await refreshAll();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleDeleteHabit = async (habitId) => {
    try {
      const res = await fetch(`${API_URL}/habits/${habitId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await refreshAll();
      }
    } catch (error) {
      console.error(error);
    }
  };

  const getPastSevenDays = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ isoString: getLocalYYYYMMDD(d), dateNum: d.getDate() });
    }
    return days;
  };

  const pastSevenDays = getPastSevenDays();
  const todayStr = getLocalYYYYMMDD(new Date());

  return (
    <div className="container">
      <h1>🔥 Habit Tracker</h1>

      <div className="new-habit-card">
        <form onSubmit={handleAddHabit} className="new-habit-form">
          <input
            type="text"
            placeholder="e.g. Drink 2L water"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
          />
          <button type="submit">Add Habit</button>
        </form>
      </div>

      <div className="habits-section">
        {isLoading ? (
          <p className="status-msg">Loading your habits...</p>
        ) : habits.length === 0 ? (
          <p className="status-msg">No habits yet. Add one above to get started!</p>
        ) : (
          habits.map((habit) => {
            if (!habit || !habit.id) return null;
            const habitCheckins = checkinsByHabit[habit.id] || [];
            const isCheckedInToday = habitCheckins.includes(todayStr);

            return (
              <div key={habit.id} className="habit-card">
                <h3>{habit.name}</h3>
                
                <p className={`streak-text ${(habit.streak ?? 0) > 0 ? 'active' : ''}`}>
                  {(habit.streak ?? 0) > 0 ? `🔥 ${habit.streak} day streak` : 'No streak yet — check in today!'}
                </p>

                <button
                  className="checkin-btn"
                  onClick={() => handleCheckIn(habit.id)}
                  disabled={isCheckedInToday}
                >
                  {isCheckedInToday ? '✅ Checked in today' : 'Check In'}
                </button>

                <div className="history-timeline">
                  {pastSevenDays.map((day) => {
                    const isDone = habitCheckins.includes(day.isoString);
                    return (
                      <div
                        key={day.isoString}
                        className={`history-box ${isDone ? 'done' : 'not-done'}`}
                        title={day.isoString}
                      >
                        {day.dateNum}
                      </div>
                    );
                  })}
                </div>

                <button
                  className="delete-btn"
                  onClick={() => handleDeleteHabit(habit.id)}
                >
                  Delete Habit
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}