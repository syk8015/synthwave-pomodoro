import './style.css';
import { initVisuals } from './visuals.js';
import { ambianceSynth } from './audio.js';
import {
  getTasks,
  saveTasks,
  getActivityGridData,
  incrementDailyActivity,
  clearAllData
} from './storage.js';

// DOM Selectors
const canvas = document.getElementById('starfield-canvas');
const soundToggleBtn = document.getElementById('sound-toggle-btn');
const iconMute = soundToggleBtn.querySelector('.icon-mute');
const iconUnmute = soundToggleBtn.querySelector('.icon-unmute');
const sliderDrone = document.getElementById('slider-drone');
const sliderRain = document.getElementById('slider-rain');

const modeTabs = document.querySelectorAll('.mode-tab');
const timerRing = document.getElementById('timer-ring');
const timerDigits = document.getElementById('timer-digits');
const timerStatus = document.getElementById('timer-status');
const btnStartPause = document.getElementById('btn-start-pause');
const btnReset = document.getElementById('btn-reset');

const taskForm = document.getElementById('add-task-form');
const taskInput = document.getElementById('task-input');
const taskList = document.getElementById('task-list');

const activityGrid = document.getElementById('activity-grid');
const totalSessionsLabel = document.getElementById('total-focus-sessions');
const btnClearStats = document.getElementById('btn-clear-stats');

// Timer Durations Configuration (in seconds)
const DURATIONS = {
  focus: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

const CIRCUMFERENCE = 2 * Math.PI * 85; // Radius is 85 in SVG

// App State
let currentMode = 'focus'; // 'focus', 'shortBreak', 'longBreak'
let timeLeft = DURATIONS.focus;
let timerInterval = null;
let isRunning = false;
let isSoundEnabled = false;
let visualsController = null;
let tasks = [];

// Initialize Dashboard
function init() {
  // 1. Initialize Visual Canvas
  if (canvas) {
    visualsController = initVisuals(canvas);
  }

  // 2. Set up SVG progress ring initial state
  timerRing.style.strokeDasharray = `${CIRCUMFERENCE}`;
  timerRing.style.strokeDashoffset = '0';

  // 3. Load data
  tasks = getTasks();
  renderTasks();
  renderActivityGrid();
  updateTimerDisplay();

  // 4. Bind event listeners
  setupEventListeners();
}

// Bind all UI Listeners
function setupEventListeners() {
  // Start / Pause
  btnStartPause.addEventListener('click', toggleTimer);

  // Reset
  btnReset.addEventListener('click', resetTimer);

  // Mode switching tabs
  modeTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const mode = e.target.getAttribute('data-mode');
      switchMode(mode);
    });
  });

  // Sound Controls
  soundToggleBtn.addEventListener('click', toggleSound);
  sliderDrone.addEventListener('input', (e) => {
    ambianceSynth.setDroneVolume(e.target.value);
  });
  sliderRain.addEventListener('input', (e) => {
    ambianceSynth.setRainVolume(e.target.value);
  });

  // Task Form Submit
  taskForm.addEventListener('submit', handleAddTask);

  // Clear data
  btnClearStats.addEventListener('click', handleClearData);
}

// --- Sound Controls ---
function toggleSound() {
  isSoundEnabled = !isSoundEnabled;

  if (isSoundEnabled) {
    ambianceSynth.start();
    iconMute.style.display = 'none';
    iconUnmute.style.display = 'block';
    soundToggleBtn.setAttribute('title', 'Disable Space Ambiance');
    soundToggleBtn.classList.add('active');
  } else {
    ambianceSynth.stop();
    iconMute.style.display = 'block';
    iconUnmute.style.display = 'none';
    soundToggleBtn.setAttribute('title', 'Enable Space Ambiance');
    soundToggleBtn.classList.remove('active');
  }
}

// --- Timer Logic ---
function toggleTimer() {
  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  if (isRunning) return;

  isRunning = true;
  timerInterval = setInterval(tick, 1000);
  
  // Update button text and visual state
  btnStartPause.querySelector('.btn-text').textContent = 'HALT ENGINE';
  btnStartPause.classList.add('active');
  timerStatus.textContent = currentMode === 'focus' ? 'ENGAGED' : 'BURNING';
  
  // Accelerate canvas speed
  if (visualsController) {
    visualsController.setSpeedState(true);
  }

  // Play/resume sound if enabled and audio context is ready
  if (isSoundEnabled) {
    ambianceSynth.start();
  }
}

function pauseTimer() {
  if (!isRunning) return;

  isRunning = false;
  clearInterval(timerInterval);
  timerInterval = null;

  btnStartPause.querySelector('.btn-text').textContent = 'START ENGINE';
  btnStartPause.classList.remove('active');
  timerStatus.textContent = 'STANDBY';

  // Slow down canvas speed
  if (visualsController) {
    visualsController.setSpeedState(false);
  }
}

function resetTimer() {
  pauseTimer();
  timeLeft = DURATIONS[currentMode];
  updateTimerDisplay();
}

function switchMode(mode) {
  if (currentMode === mode) return;

  currentMode = mode;
  
  // Update active tab classes
  modeTabs.forEach(tab => {
    if (tab.getAttribute('data-mode') === mode) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  pauseTimer();
  timeLeft = DURATIONS[currentMode];
  updateTimerDisplay();
}

function tick() {
  timeLeft--;
  updateTimerDisplay();

  if (timeLeft <= 0) {
    handleTimerComplete();
  }
}

function updateTimerDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timeString = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  
  // 1. Digital text update
  timerDigits.textContent = timeString;

  // 2. Tab title update
  const modeLabel = currentMode === 'focus' ? 'FOCUS' : 'BREAK';
  document.title = `(${timeString}) AURA // ${modeLabel}`;

  // 3. SVG progress ring update
  const total = DURATIONS[currentMode];
  const offset = CIRCUMFERENCE * (1 - timeLeft / total);
  timerRing.style.strokeDashoffset = offset;
}

function handleTimerComplete() {
  pauseTimer();
  
  // Play retro synthesised chime
  ambianceSynth.playAlarm();

  // If focus session completed, increment daily grid stats
  if (currentMode === 'focus') {
    incrementDailyActivity();
    renderActivityGrid();
    
    // Auto shift to Break
    switchMode('shortBreak');
    timerStatus.textContent = 'COMPLETE // TAKE BREAK';
  } else {
    // Break completed, shift to focus
    switchMode('focus');
    timerStatus.textContent = 'BREAK OVER // ENGAGE';
  }
}

// --- Task Manager Logic ---
function handleAddTask(e) {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: Date.now().toString(),
    text,
    completed: false
  };

  tasks.push(newTask);
  saveTasks(tasks);
  renderTasks();
  
  taskInput.value = '';
}

function toggleTask(id) {
  tasks = tasks.map(task => {
    if (task.id === id) {
      return { ...task, completed: !task.completed };
    }
    return task;
  });
  saveTasks(tasks);
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  saveTasks(tasks);
  renderTasks();
}

function renderTasks() {
  taskList.innerHTML = '';
  
  if (tasks.length === 0) {
    taskList.innerHTML = `<li class="task-item" style="color: var(--color-text-muted); font-size: 0.8rem; justify-content: center;">No targets in queue.</li>`;
    return;
  }

  tasks.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.innerHTML = `
      <div class="task-item-content">
        <label class="task-checkbox-wrapper">
          <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} />
          <span class="task-checkbox-custom"></span>
        </label>
        <span class="task-label">${task.text}</span>
      </div>
      <button class="task-delete-btn" aria-label="Delete Task">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
      </button>
    `;

    // Listeners
    li.querySelector('.task-item-content').addEventListener('click', (e) => {
      // Don't trigger twice if clicking label
      if (e.target.tagName !== 'INPUT') {
        toggleTask(task.id);
      }
    });

    li.querySelector('.task-checkbox').addEventListener('change', () => {
      toggleTask(task.id);
    });

    li.querySelector('.task-delete-btn').addEventListener('click', () => {
      deleteTask(task.id);
    });

    taskList.appendChild(li);
  });
}

// --- Activity Tracker Logic ---
function renderActivityGrid() {
  activityGrid.innerHTML = '';
  
  // Generate 14 weeks of history
  const gridData = getActivityGridData(14);
  let totalCycles = 0;

  gridData.forEach(day => {
    totalCycles += day.count;
    
    const cell = document.createElement('div');
    cell.className = `activity-cell`;
    
    // Assign coloring levels
    if (day.count === 0) {
      cell.classList.add('level-0');
    } else if (day.count === 1) {
      cell.classList.add('level-1');
    } else if (day.count === 2) {
      cell.classList.add('level-2');
    } else {
      cell.classList.add('level-3');
    }
    
    // Add tooltip
    cell.setAttribute('title', `${day.count} cycle(s) on ${day.formattedDate}`);
    activityGrid.appendChild(cell);
  });

  totalSessionsLabel.textContent = `${totalCycles} CYCLE${totalCycles !== 1 ? 'S' : ''}`;
}

function handleClearData() {
  if (confirm('Are you sure you want to reset all tasks and focus history logs?')) {
    clearAllData();
    tasks = [];
    renderTasks();
    renderActivityGrid();
    switchMode('focus');
  }
}

// Run Initialization
document.addEventListener('DOMContentLoaded', init);
// Run immediately if DOM already parsed (HMR safety)
if (document.readyState === 'interactive' || document.readyState === 'complete') {
  init();
}
