// LocalStorage data persistence layer for Tasks and Pomodoro Activity History

const STORAGE_KEYS = {
  TASKS: 'aura_focus_tasks',
  ACTIVITY: 'aura_focus_activity'
};

// 1. Task Operations
export function getTasks() {
  const data = localStorage.getItem(STORAGE_KEYS.TASKS);
  return data ? JSON.parse(data) : [
    { id: 't1', text: 'Engage hyperdrive and focus', completed: false },
    { id: 't2', text: 'Calibrate cosmic sensors', completed: true }
  ];
}

export function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
}

// 2. Activity History Operations (GitHub-style calendar grid)
export function getActivityLog() {
  const data = localStorage.getItem(STORAGE_KEYS.ACTIVITY);
  return data ? JSON.parse(data) : {};
}

export function saveActivityLog(log) {
  localStorage.setItem(STORAGE_KEYS.ACTIVITY, JSON.stringify(log));
}

// Log a completed pomodoro focus session for today
export function incrementDailyActivity() {
  const log = getActivityLog();
  const todayStr = getLocalDateString(new Date());
  
  log[todayStr] = (log[todayStr] || 0) + 1;
  saveActivityLog(log);
  return log;
}

// Helper to format Date object into YYYY-MM-DD local string safely
export function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Clear all local storage data
export function clearAllData() {
  localStorage.removeItem(STORAGE_KEYS.TASKS);
  localStorage.removeItem(STORAGE_KEYS.ACTIVITY);
}

// Generate array of date objects representing the grid blocks (e.g. 14 weeks of history)
export function getActivityGridData(weeksCount = 14) {
  const log = getActivityLog();
  const gridData = [];
  
  const today = new Date();
  // Find Sunday of 'weeksCount' weeks ago to align the grid nicely
  // 0 is Sunday, 1 is Monday...
  const totalDays = weeksCount * 7;
  
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - totalDays + 1);
  
  for (let i = 0; i < totalDays; i++) {
    const currentDate = new Date(startDate);
    currentDate.setDate(startDate.getDate() + i);
    
    const dateStr = getLocalDateString(currentDate);
    const count = log[dateStr] || 0;
    
    gridData.push({
      dateStr,
      count,
      dayOfWeek: currentDate.getDay(), // 0 = Sunday, 1 = Monday...
      formattedDate: currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    });
  }
  
  return gridData;
}
