// Enhanced IPC Event Simulation with Statistics and Visualizations

// Statistics tracking
const stats = {
  totalEvents: 0,
  messageCount: 0,
  deadlockCount: 0,
  processCount: 0
};

// Active processes tracking
const activeProcesses = new Set();

// Enhanced IPC events with categories
const IPC_EVENTS = {
  message: [
    { text: "Process A sent message to Process B via message queue", type: "info", from: "A", to: "B" },
    { text: "Process C forwarded message to Process D", type: "info", from: "C", to: "D" },
    { text: "Process B acknowledged message from Process A", type: "success", from: "B", to: "A" },
    { text: "Process A broadcast message to all processes", type: "info", from: "A", to: "All" },
    { text: "Message delivery confirmed: P1 → P2", type: "success", from: "P1", to: "P2" }
  ],
  sharedMemory: [
    { text: "Process C updated shared memory segment #0x2A4F", type: "warning", resource: "memory" },
    { text: "Shared memory write by Process E (region: 0x4000-0x5000)", type: "warning", resource: "memory" },
    { text: "Process A reading from shared memory segment #3", type: "info", resource: "memory" },
    { text: "Shared memory conflict resolved between P2 and P3", type: "success", resource: "memory" },
    { text: "Memory segment #5 allocated (size: 4KB)", type: "info", resource: "memory" }
  ],
  semaphore: [
    { text: "Semaphore wait() executed by Process P1", type: "info", resource: "semaphore" },
    { text: "Semaphore signal() executed by Process P2", type: "success", resource: "semaphore" },
    { text: "Process A acquired semaphore [sem_mutex_1]", type: "success", resource: "semaphore" },
    { text: "Process B released semaphore [sem_mutex_1]", type: "success", resource: "semaphore" },
    { text: "Semaphore timeout: Process C waiting too long", type: "warning", resource: "semaphore" }
  ],
  deadlock: [
    { text: "⚠️ DEADLOCK DETECTED: Process X ↔ Process Y", type: "error", resource: "deadlock" },
    { text: "⚠️ Circular wait detected: P1 → P2 → P3 → P1", type: "error", resource: "deadlock" },
    { text: "⚠️ Resource deadlock: Process A and B blocked", type: "error", resource: "deadlock" },
    { text: "⚠️ CRITICAL: Multiple processes in deadlock state", type: "error", resource: "deadlock" }
  ],
  queue: [
    { text: "Message queue length increased to 7 messages", type: "info", resource: "queue" },
    { text: "Message enqueued: Priority HIGH | Size: 256 bytes", type: "info", resource: "queue" },
    { text: "Message dequeued by Process A (queue_id: 3)", type: "success", resource: "queue" },
    { text: "Message queue overflow prevented (max: 10)", type: "warning", resource: "queue" },
    { text: "Queue cleared: 5 messages flushed", type: "warning", resource: "queue" }
  ],
  pipe: [
    { text: "Pipe buffer 85% full - backpressure detected", type: "warning" },
    { text: "Named pipe created: /tmp/ipc_pipe_1234", type: "info" },
    { text: "Process D blocked on pipe read", type: "warning" },
    { text: "Pipe closed by Process A", type: "info" }
  ],
  socket: [
    { text: "Socket connection established: P1 ↔ P2 (port: 8080)", type: "success" },
    { text: "TCP handshake completed between Process A and B", type: "success" },
    { text: "Socket timeout on Process C (connection lost)", type: "error" },
    { text: "UDP datagram sent: 512 bytes", type: "info" }
  ]
};

// DOM Elements
const logConsole = document.getElementById("logConsole");
const generateBtn = document.getElementById("generateBtn");
const autoToggleBtn = document.getElementById("autoToggleBtn");
const clearBtn = document.getElementById("clearBtn");
const exportBtn = document.getElementById("exportBtn");

const processA = document.getElementById("processA");
const processB = document.getElementById("processB");
const messageFlow = document.getElementById("messageFlow");

// Statistics display elements
const totalEventsEl = document.getElementById("totalEvents");
const messageCountEl = document.getElementById("messageCount");
const deadlockCountEl = document.getElementById("deadlockCount");
const processCountEl = document.getElementById("processCount");

// Resource status elements
const sharedMemStatusEl = document.getElementById("sharedMemStatus");
const semaphoreStatusEl = document.getElementById("semaphoreStatus");
const queueStatusEl = document.getElementById("queueStatus");

// Auto mode state
let autoMode = false;
let autoIntervalId = null;

// Resource state
let queueLength = 0;
let semaphoreAvailable = 3;
let lastMemoryAccess = null;

// Format timestamp
function getTimeStamp() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${ms}`;
}

// Update statistics display
function updateStats() {
  totalEventsEl.textContent = stats.totalEvents;
  messageCountEl.textContent = stats.messageCount;
  deadlockCountEl.textContent = stats.deadlockCount;
  processCountEl.textContent = activeProcesses.size;
}

// Update resource status
function updateResourceStatus(event) {
  if (event.resource === 'memory') {
    lastMemoryAccess = event.text.match(/Process [A-Z]/)?.[0] || "Unknown";
    sharedMemStatusEl.textContent = `Last access: ${lastMemoryAccess}`;
    sharedMemStatusEl.style.color = '#0369a1';
  } else if (event.resource === 'semaphore') {
    if (event.text.includes('acquired') || event.text.includes('wait()')) {
      semaphoreAvailable = Math.max(0, semaphoreAvailable - 1);
    } else if (event.text.includes('released') || event.text.includes('signal()')) {
      semaphoreAvailable = Math.min(3, semaphoreAvailable + 1);
    }
    semaphoreStatusEl.textContent = `Available: ${semaphoreAvailable}/3`;
    semaphoreStatusEl.style.color = semaphoreAvailable > 0 ? '#0369a1' : '#dc2626';
  } else if (event.resource === 'queue') {
    if (event.text.includes('increased') || event.text.includes('enqueued')) {
      queueLength = Math.min(10, queueLength + 1);
    } else if (event.text.includes('dequeued') || event.text.includes('cleared')) {
      queueLength = event.text.includes('cleared') ? 0 : Math.max(0, queueLength - 1);
    }
    queueStatusEl.textContent = `Length: ${queueLength}/10`;
    queueStatusEl.style.color = queueLength > 7 ? '#dc2626' : '#0369a1';
  }
}

// Animate process communication
function animateProcessCommunication(from, to) {
  if (from === 'A') {
    processA.classList.add('active');
    setTimeout(() => processA.classList.remove('active'), 1000);
  }
  if (to === 'B') {
    setTimeout(() => {
      processB.classList.add('active');
      setTimeout(() => processB.classList.remove('active'), 1000);
    }, 500);
  }
}

// Update process status
function updateProcessStatus(process, status) {
  const statusEl = document.querySelector(`#process${process} .process-status`);
  if (statusEl) {
    statusEl.textContent = status;
  }
}

// Add log line to console
function addLogLine(message, type = "info") {
  const line = document.createElement("div");
  line.className = `log-line ${type}`;
  line.textContent = `[${getTimeStamp()}] ${message}`;
  logConsole.appendChild(line);

  // Auto-scroll to bottom
  logConsole.scrollTop = logConsole.scrollHeight;

  // Limit console to 100 lines
  while (logConsole.children.length > 100) {
    logConsole.removeChild(logConsole.firstChild);
  }
}

// Generate random IPC event
function generateIpcEvent() {
  const categories = Object.keys(IPC_EVENTS);
  const randomCategory = categories[Math.floor(Math.random() * categories.length)];
  const events = IPC_EVENTS[randomCategory];
  const event = events[Math.floor(Math.random() * events.length)];

  // Add log line
  addLogLine(event.text, event.type);

  // Update statistics
  stats.totalEvents++;

  if (randomCategory === 'message') {
    stats.messageCount++;
    if (event.from) activeProcesses.add(event.from);
    if (event.to) activeProcesses.add(event.to);
    if (event.from && event.to) {
      animateProcessCommunication(event.from, event.to);
      updateProcessStatus(event.from, `Sending to ${event.to}`);
      updateProcessStatus(event.to, `Receiving from ${event.from}`);
      setTimeout(() => {
        updateProcessStatus(event.from, 'Idle');
        updateProcessStatus(event.to, 'Idle');
      }, 1500);
    }
  }

  if (randomCategory === 'deadlock') {
    stats.deadlockCount++;
  }

  // Update resource status
  if (event.resource) {
    updateResourceStatus(event);
  }

  // Extract process names
  const processMatch = event.text.match(/Process [A-Z]/g);
  if (processMatch) {
    processMatch.forEach(p => {
      const processName = p.split(' ')[1];
      activeProcesses.add(processName);
    });
  }

  updateStats();
}

// Clear console
function clearConsole() {
  logConsole.innerHTML = '';
  addLogLine("Console cleared by user", "warning");
  addLogLine("IPC Debugger ready - monitoring resumed", "success");
}

// Export logs
function exportLogs() {
  const logs = Array.from(logConsole.children)
    .map(line => line.textContent)
    .join('\n');
  
  const blob = new Blob([logs], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ipc_debugger_logs_${Date.now()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  addLogLine("Logs exported successfully", "success");
}

// Toggle auto mode
function toggleAutoMode() {
  autoMode = !autoMode;

  if (autoMode) {
    autoToggleBtn.innerHTML = '<span class="btn-icon">⏸️</span> Stop Auto';
    autoToggleBtn.classList.remove('btn-secondary');
    autoToggleBtn.classList.add('btn-danger');
    addLogLine("=== AUTO MODE ACTIVATED: Simulating continuous IPC activity ===", "success");
    autoIntervalId = setInterval(generateIpcEvent, 1200);
  } else {
    autoToggleBtn.innerHTML = '<span class="btn-icon">▶️</span> Auto Mode';
    autoToggleBtn.classList.remove('btn-danger');
    autoToggleBtn.classList.add('btn-secondary');
    addLogLine("=== AUTO MODE DEACTIVATED ===", "warning");
    clearInterval(autoIntervalId);
  }
}

// Initialize
function init() {
  addLogLine("╔════════════════════════════════════════════════════════╗", "info");
  addLogLine("║  IPC DEBUGGER v2.0 - System Initialized               ║", "success");
  addLogLine("╚════════════════════════════════════════════════════════╝", "info");
  addLogLine("Monitoring inter-process communication channels...", "info");
  addLogLine("Tracking: Messages, Shared Memory, Semaphores, Pipes, Sockets", "info");
  addLogLine("Ready to capture IPC events. Click 'Generate Event' or enable Auto Mode.", "success");
  
  // Add some initial processes
  ['A', 'B', 'C'].forEach(p => activeProcesses.add(p));
  updateStats();
}

// Event listeners
generateBtn.addEventListener("click", generateIpcEvent);
autoToggleBtn.addEventListener("click", toggleAutoMode);
clearBtn.addEventListener("click", clearConsole);
exportBtn.addEventListener("click", exportLogs);

// Initialize on load
init();


script.js