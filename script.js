const STORAGE_KEY = "taskflow.tasks";

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const dateInput = document.querySelector("#dateInput");
const timeInput = document.querySelector("#timeInput");
const searchInput = document.querySelector("#searchInput");
const taskList = document.querySelector("#taskList");
const taskTemplate = document.querySelector("#taskTemplate");
const emptyState = document.querySelector("#emptyState");
const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompleted = document.querySelector("#clearCompleted");
const totalCount = document.querySelector("#totalCount");
const activeCount = document.querySelector("#activeCount");
const doneCount = document.querySelector("#doneCount");

let tasks = loadTasks();
let currentFilter = "all";
let draggedTaskId = null;

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = taskInput.value.trim();
  if (!title) return;

  tasks.unshift({
    id: crypto.randomUUID(),
    title,
    date: dateInput.value,
    time: timeInput.value,
    completed: false,
    createdAt: Date.now()
  });

  taskForm.reset();
  saveAndRender();
});

searchInput.addEventListener("input", renderTasks);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      filterButton.classList.toggle("active", filterButton === button);
    });
    renderTasks();
  });
});

clearCompleted.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveAndRender();
});

function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function saveAndRender() {
  saveTasks();
  renderTasks();
}

function renderTasks() {
  const visibleTasks = getVisibleTasks();
  taskList.innerHTML = "";

  visibleTasks.forEach((task) => {
    const taskItem = taskTemplate.content.firstElementChild.cloneNode(true);
    taskItem.dataset.id = task.id;
    taskItem.classList.toggle("completed", task.completed);

    taskItem.querySelector(".task-title").textContent = task.title;
    taskItem.querySelector(".task-meta").textContent = formatTaskDate(task.date, task.time);

    const completeToggle = taskItem.querySelector(".complete-toggle");
    const editButton = taskItem.querySelector(".edit-btn");
    const deleteButton = taskItem.querySelector(".delete-btn");
    const editForm = taskItem.querySelector(".edit-form");
    const editTitle = taskItem.querySelector(".edit-title");
    const editDate = taskItem.querySelector(".edit-date");
    const editTime = taskItem.querySelector(".edit-time");
    const cancelButton = taskItem.querySelector(".cancel-btn");

    editTitle.value = task.title;
    editDate.value = task.date;
    editTime.value = task.time;

    completeToggle.addEventListener("click", () => {
      task.completed = !task.completed;
      saveAndRender();
    });

    editButton.addEventListener("click", () => {
      taskItem.classList.add("editing");
      editTitle.focus();
    });

    cancelButton.addEventListener("click", () => {
      taskItem.classList.remove("editing");
    });

    editForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nextTitle = editTitle.value.trim();
      if (!nextTitle) return;

      task.title = nextTitle;
      task.date = editDate.value;
      task.time = editTime.value;
      saveAndRender();
    });

    deleteButton.addEventListener("click", () => {
      tasks = tasks.filter((currentTask) => currentTask.id !== task.id);
      saveAndRender();
    });

    taskItem.addEventListener("dragstart", () => {
      draggedTaskId = task.id;
      taskItem.classList.add("dragging");
    });

    taskItem.addEventListener("dragend", () => {
      draggedTaskId = null;
      taskItem.classList.remove("dragging");
    });

    taskItem.addEventListener("dragover", (event) => {
      event.preventDefault();
    });

    taskItem.addEventListener("drop", () => {
      if (!draggedTaskId || draggedTaskId === task.id) return;
      reorderTasks(draggedTaskId, task.id);
    });

    taskList.append(taskItem);
  });

  emptyState.classList.toggle("visible", visibleTasks.length === 0);
  updateSummary();
}

function getVisibleTasks() {
  const searchTerm = searchInput.value.trim().toLowerCase();

  return tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchTerm);
    const matchesFilter =
      currentFilter === "all" ||
      (currentFilter === "active" && !task.completed) ||
      (currentFilter === "completed" && task.completed);

    return matchesSearch && matchesFilter;
  });
}

function reorderTasks(sourceId, targetId) {
  const sourceIndex = tasks.findIndex((task) => task.id === sourceId);
  const targetIndex = tasks.findIndex((task) => task.id === targetId);

  if (sourceIndex === -1 || targetIndex === -1) return;

  const [movedTask] = tasks.splice(sourceIndex, 1);
  tasks.splice(targetIndex, 0, movedTask);
  saveAndRender();
}

function updateSummary() {
  const completedTasks = tasks.filter((task) => task.completed).length;
  totalCount.textContent = tasks.length;
  doneCount.textContent = completedTasks;
  activeCount.textContent = tasks.length - completedTasks;
}

function formatTaskDate(date, time) {
  if (!date && !time) return "No date or time set";

  if (date && time) {
    const dueDate = new Date(`${date}T${time}`);
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(dueDate);
  }

  if (date) {
    const dueDate = new Date(`${date}T00:00`);
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(dueDate);
  }

  return `Time: ${time}`;
}

renderTasks();
