// ====== Elements ======
const monthYearEl = document.getElementById('monthYear');
const daysGridEl  = document.getElementById('daysGrid');
const prevBtn     = document.getElementById('prevMonth');
const nextBtn     = document.getElementById('nextMonth');

const modal       = document.getElementById('taskModal');
const closeModal  = document.getElementById('closeModal');
const taskListEl  = document.getElementById('taskList');
const taskInput   = document.getElementById('taskInput');
const addTaskBtn  = document.getElementById('addTaskBtn');

let current = new Date();
let selectedKey = null;

// Persist tasks in localStorage
const LS_KEY = 'dwt_tasks_v1';
let tasks = JSON.parse(localStorage.getItem(LS_KEY) || '{}');

// ====== History Storage ======
const HS_KEY = 'dwt_history_v1';
let history = JSON.parse(localStorage.getItem(HS_KEY) || '[]');

function save() {
  localStorage.setItem(LS_KEY, JSON.stringify(tasks));
}
function saveHistory() {
  localStorage.setItem(HS_KEY, JSON.stringify(history));
}
function logHistory(entry) {
  entry.timestamp = new Date().toLocaleString();
  history.push(entry);
  saveHistory();
}

// ====== Helpers ======
const pad = n => String(n).padStart(2,'0');
const toKey = (y,m,d) => `${y}-${pad(m+1)}-${pad(d)}`;

function openModalFor(key){
  selectedKey = key;
  renderTaskList();
  modal.classList.add('show');
  taskInput.focus();
}
function closeModalBox(){
  modal.classList.remove('show');
  selectedKey = null;
}

// ====== Calendar Render ======
function renderCalendar(){
  const y = current.getFullYear();
  const m = current.getMonth();

  monthYearEl.textContent = `${current.toLocaleString('default',{month:'long'})} ${y}`;
  daysGridEl.innerHTML = '';

  // Leading blanks
  const firstDayIndex = new Date(y,m,1).getDay();
  for(let i=0;i<firstDayIndex;i++){
    const blank = document.createElement('div');
    blank.className = 'day-cell';
    blank.style.visibility = 'hidden';
    daysGridEl.appendChild(blank);
  }

  const lastDate = new Date(y,m+1,0).getDate();
  for(let d=1; d<=lastDate; d++){
    const cell = document.createElement('div');
    cell.className = 'day-cell';

    const num = document.createElement('div');
    num.className = 'day-num';
    num.textContent = d;
    cell.appendChild(num);

    // Today ring
    const today = new Date();
    if(d===today.getDate() && m===today.getMonth() && y===today.getFullYear()){
      const ring = document.createElement('div');
      ring.className = 'today-ring';
      ring.textContent = d;
      num.style.visibility = 'hidden';
      cell.appendChild(ring);
    }

    // Icons (💻 or ❤️)
    const key = toKey(y,m,d);
    const t = tasks[key] || [];
    if(t.length){
      const allDone = t.every(x=>x.done);
      const icon = document.createElement('div');
      icon.className = 'icon-badge';
      icon.textContent = allDone ? '❤️' : '💻';
      icon.title = allDone ? 'All tasks done' : 'Tasks pending';
      cell.appendChild(icon);
    }

    cell.addEventListener('click', ()=> openModalFor(key));
    daysGridEl.appendChild(cell);
  }
}

// ====== Task List in Modal ======
function renderTaskList(){
  taskListEl.innerHTML = '';
  const list = tasks[selectedKey] || [];

  if(!list.length){
    const empty = document.createElement('div');
    empty.className = 'task-item';
    empty.innerHTML = `<span class="task-text" style="opacity:.7">No tasks yet — add one below.</span>`;
    taskListEl.appendChild(empty);
  } else {
    list.forEach((t, i) => {
      const row = document.createElement('div');
      row.className = 'task-item';

      const text = document.createElement('span');
      text.className = 'task-text' + (t.done ? ' done' : '');
      text.textContent = t.text;

      const actions = document.createElement('div');

      const doneBtn = document.createElement('button');
      doneBtn.className = 'btn done-btn';
      doneBtn.textContent = '✔️ Done';
      doneBtn.title = 'Mark as done';
      doneBtn.onclick = () => {
        list[i].done = true;
        tasks[selectedKey] = list;
        save();
        logHistory({ text: t.text, dateKey: selectedKey, action: "done" });
        renderTaskList(); renderCalendar();
      };

      const editBtn = document.createElement('button');
      editBtn.className = 'btn edit-btn';
      editBtn.textContent = '✏️ Edit';
      editBtn.title = 'Edit this task';
      editBtn.onclick = () => {
        const newText = prompt('Edit task:', t.text);
        if(newText && newText.trim()){
          const oldText = list[i].text;
          list[i].text = newText.trim();
          save();
          logHistory({ oldText, newText: newText.trim(), dateKey: selectedKey, action: "edited" });
          renderTaskList(); renderCalendar();
        }
      };

      const delBtn = document.createElement('button');
      delBtn.className = 'btn delete-btn';
      delBtn.textContent = 'Del Me🗑️';
      delBtn.title = 'Delete this task';
      delBtn.onclick = () => {
        const deleted = list[i].text;
        list.splice(i,1);
        if(!list.length) delete tasks[selectedKey];
        save();
        logHistory({ text: deleted, dateKey: selectedKey, action: "deleted" });
        renderTaskList(); renderCalendar();
      };

      actions.append(doneBtn, editBtn, delBtn);
      row.append(text, actions);
      taskListEl.appendChild(row);
    });
  }
}

// ====== Add Task ======
function addTask(){
  const txt = taskInput.value.trim();
  if(!txt) return;

  if(!tasks[selectedKey]) tasks[selectedKey] = [];
  tasks[selectedKey].push({ text: txt, done:false });

  logHistory({ text: txt, dateKey: selectedKey, action: "added" });

  taskInput.value='';
  save(); renderTaskList(); renderCalendar();
}

// ====== Events ======
prevBtn.addEventListener('click', ()=>{ current.setMonth(current.getMonth()-1); renderCalendar(); });
nextBtn.addEventListener('click', ()=>{ current.setMonth(current.getMonth()+1); renderCalendar(); });

addTaskBtn.addEventListener('click', addTask);
taskInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter') addTask(); });

closeModal.addEventListener('click', closeModalBox);
modal.addEventListener('click', (e)=>{ if(e.target===modal) closeModalBox(); });

// ====== Download History ======
document.getElementById('downloadHistoryBtn').addEventListener('click', ()=>{
  if(!history.length){
    alert("No history yet!");
    return;
  }
  let csv = "Text,DateKey,Action,Timestamp\n";
  history.forEach(h=>{
    csv += `"${h.text||h.oldText||""}","${h.dateKey||""}","${h.action}","${h.timestamp}"\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'task_history.csv';
  a.click();
  URL.revokeObjectURL(url);
});

// ====== Init ======
renderCalendar();
