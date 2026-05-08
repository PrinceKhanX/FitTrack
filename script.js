const STORAGE_KEY = "fittrack.workouts.v1";
const workouts = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

// Elements
const workoutForm = document.getElementById("workout-form");
const workoutList = document.getElementById("workout-list");
const clearWorkoutsBtn = document.getElementById("clear-workouts");
const addDemoDataBtn = document.getElementById("add-demo-data");
const workoutDateInput = document.getElementById("workout-date");

const bmiForm = document.getElementById("bmi-form");
const bmiOutput = document.getElementById("bmi-output");

const timerSecondsInput = document.getElementById("timer-seconds");
const timerDisplay = document.getElementById("timer-display");
const startTimerBtn = document.getElementById("start-timer");
const resetTimerBtn = document.getElementById("reset-timer");

let timerHandle = null;
let timerRemaining = Number(timerSecondsInput.value) || 60;

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// ---------- Utility ----------
function saveWorkouts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workouts));
}

function formatDate(isoDate) {
  return new Date(isoDate).toLocaleString();
}

function getVolume(entry) {
  return entry.sets * entry.reps * entry.weight;
}

// ---------- Workout ----------
function renderWorkouts() {
  workoutList.innerHTML = "";

  if (workouts.length === 0) {
    workoutList.innerHTML = '<li class="text-slate-400">No workouts logged yet.</li>';
  } else {
    workouts
      .slice()
      .reverse()
      .forEach((entry) => {
        const li = document.createElement("li");
        li.className = "rounded border border-slate-800 bg-slate-950 px-3 py-2";
        li.textContent = `${entry.exercise} - ${entry.sets}x${entry.reps} @ ${entry.weight}kg (${formatDate(entry.timestamp)})`;
        workoutList.appendChild(li);
      });
  }

  drawCharts();
}

workoutForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const selectedDate = workoutDateInput.value;
  const timestamp = selectedDate
    ? new Date(`${selectedDate}T12:00:00`).toISOString()
    : new Date().toISOString();

  const entry = {
    exercise: document.getElementById("exercise").value.trim(),
    sets: Number(document.getElementById("sets").value),
    reps: Number(document.getElementById("reps").value),
    weight: Number(document.getElementById("weight").value),
    timestamp
  };

  workouts.push(entry);
  saveWorkouts();
  workoutForm.reset();
  workoutDateInput.value = "";
  renderWorkouts();
});

clearWorkoutsBtn.addEventListener("click", () => {
  workouts.length = 0;
  saveWorkouts();
  renderWorkouts();
});

// ---------- Demo data ----------
addDemoDataBtn.addEventListener("click", () => {
  const now = new Date();

  // 7 uneven recent days
  const weeklyDemo = [
    { exercise: "Bench Press", sets: 3, reps: 8, weight: 55, daysAgo: 6 },
    { exercise: "Squat", sets: 5, reps: 5, weight: 95, daysAgo: 5 },
    { exercise: "Lat Pulldown", sets: 4, reps: 12, weight: 42.5, daysAgo: 4 },
    { exercise: "Deadlift", sets: 2, reps: 4, weight: 120, daysAgo: 3 },
    { exercise: "Shoulder Press", sets: 4, reps: 10, weight: 32.5, daysAgo: 2 },
    { exercise: "Leg Press", sets: 4, reps: 15, weight: 130, daysAgo: 1 },
    { exercise: "Barbell Row", sets: 3, reps: 9, weight: 60, daysAgo: 0 }
  ];

  // extra months so monthly chart is filled
  const monthlyDemo = [
    { exercise: "Deadlift", sets: 3, reps: 5, weight: 105, monthOffset: 1 },
    { exercise: "Bench Press", sets: 4, reps: 6, weight: 70, monthOffset: 2 },
    { exercise: "Squat", sets: 5, reps: 5, weight: 100, monthOffset: 3 },
    { exercise: "Lat Pulldown", sets: 4, reps: 12, weight: 45, monthOffset: 4 },
    { exercise: "Leg Press", sets: 4, reps: 10, weight: 140, monthOffset: 5 }
  ];

  weeklyDemo.forEach((item) => {
    const d = new Date(now);
    d.setDate(now.getDate() - item.daysAgo);
    workouts.push({
      exercise: item.exercise,
      sets: item.sets,
      reps: item.reps,
      weight: item.weight,
      timestamp: d.toISOString()
    });
  });

  monthlyDemo.forEach((item) => {
    const d = new Date(now);
    d.setMonth(now.getMonth() - item.monthOffset);
    d.setDate(15);
    workouts.push({
      exercise: item.exercise,
      sets: item.sets,
      reps: item.reps,
      weight: item.weight,
      timestamp: d.toISOString()
    });
  });

  saveWorkouts();
  renderWorkouts();
});

// ---------- BMI ----------
bmiForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const heightCm = Number(document.getElementById("height").value);
  const weightKg = Number(document.getElementById("bmi-weight").value);
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);

  let category = "Obese";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi < 25) category = "Normal";
  else if (bmi < 30) category = "Overweight";

  bmiOutput.textContent = `BMI: ${bmi.toFixed(1)} (${category})`;
});

// ---------- Timer ----------
function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const secs = (totalSeconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

function syncTimerDisplay() {
  timerDisplay.textContent = formatDuration(timerRemaining);
}

startTimerBtn.addEventListener("click", () => {
  if (timerHandle) return;

  timerRemaining = Number(timerSecondsInput.value) || 60;
  syncTimerDisplay();

  timerHandle = setInterval(() => {
    timerRemaining -= 1;
    syncTimerDisplay();

    if (timerRemaining <= 0) {
      clearInterval(timerHandle);
      timerHandle = null;
      timerDisplay.textContent = "Done!";
    }
  }, 1000);
});

resetTimerBtn.addEventListener("click", () => {
  clearInterval(timerHandle);
  timerHandle = null;
  timerRemaining = Number(timerSecondsInput.value) || 60;
  syncTimerDisplay();
});

// ---------- Charts ----------
function drawBarChart(canvasId, entries) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Handle retina displays
  const dpr = window.devicePixelRatio || 1;
  const cssWidth = canvas.clientWidth || 320;
  const cssHeight = canvas.clientHeight || 190;
  canvas.width = Math.floor(cssWidth * dpr);
  canvas.height = Math.floor(cssHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const width = cssWidth;
  const height = cssHeight;
  const pad = 25;

  // Background
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, width, height);

  // If no data, show placeholder bars
  const data = entries.length
    ? entries
    : [
        { label: "Sat", value: 20 },
        { label: "Sun", value: 35 },
        { label: "Mon", value: 28 },
        { label: "Tue", value: 45 }
      ];

  const maxValue = Math.max(...data.map((item) => item.value), 1);
  const barWidth = Math.max(12, (width - pad * 2) / data.length - 8);

  data.forEach((item, i) => {
    const x = pad + i * (barWidth + 8);
    const barHeight = ((height - pad * 2) * item.value) / maxValue;
    const y = height - pad - barHeight;

    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "10px sans-serif";
    ctx.fillText(item.label, x, height - 8);
  });
}

function drawCharts() {
  const dailyTotals = {};   // key: YYYY-MM-DD
  const monthlyTotals = {}; // key: YYYY-MM

  workouts.forEach((entry) => {
    const d = new Date(entry.timestamp);
    const dayKey = d.toISOString().slice(0, 10);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const volume = getVolume(entry);

    dailyTotals[dayKey] = (dailyTotals[dayKey] || 0) + volume;
    monthlyTotals[monthKey] = (monthlyTotals[monthKey] || 0) + volume;
  });

  // Last 7 calendar days (always 7 bars)
  const weeklyEntries = [];
  const today = new Date();

  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dayKey = d.toISOString().slice(0, 10);

    weeklyEntries.push({
      label: dayNames[d.getDay()],
      value: dailyTotals[dayKey] || 0
    });
  }

  // Last 6 calendar months (always 6 bars)
  const monthlyEntries = [];
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(monthStart);
    d.setMonth(monthStart.getMonth() - i);
    const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

    monthlyEntries.push({
      label: monthNames[d.getMonth()],
      value: monthlyTotals[monthKey] || 0
    });
  }

  drawBarChart("weekly-chart", weeklyEntries);
  drawBarChart("monthly-chart", monthlyEntries);
}

window.addEventListener("resize", drawCharts);

// ---------- Initial load ----------
syncTimerDisplay();
renderWorkouts();
document.getElementById("current-year").textContent = new Date().getFullYear();