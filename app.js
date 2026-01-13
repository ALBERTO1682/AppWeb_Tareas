let tasks = []
let currentDate = new Date()

// Elementos del DOM
const calendarGrid = document.getElementById("calendar-grid")
const prevMonthBtn = document.getElementById("prev-month")
const nextMonthBtn = document.getElementById("next-month")
const todayBtn = document.getElementById("today-btn")
const currentMonthLabel = document.getElementById("current-month")
const modal = document.getElementById("modal")
const taskForm = document.getElementById("task-form")
const taskInput = document.getElementById("task-input")
const taskDateInput = document.getElementById("task-date")
const taskIdInput = document.getElementById("task-id")
const modalTitle = document.getElementById("modal-title")
const closeModalBtn = document.getElementById("close-modal")
const cancelBtn = document.getElementById("cancel-btn")

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
  loadTasks()
  renderMonth()
  setupEventListeners()
})

// Formatear fecha como clave (YYYY-MM-DD)
function formatDateKey(date) {
  return date.toISOString().split("T")[0]
}

// Formatear fecha para mostrar
function formatDisplayDate(dateStr) {
  const date = new Date(dateStr + "T00:00:00")
  return date.toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
}

// Cargar tareas desde localStorage
function loadTasks() {
  const stored = localStorage.getItem("calendar-tasks")
  if (stored) {
    tasks = JSON.parse(stored)
  }
}

// Guardar tareas en localStorage
function saveTasks() {
  localStorage.setItem("calendar-tasks", JSON.stringify(tasks))
}

// Configurar event listeners
function setupEventListeners() {
  prevMonthBtn.addEventListener("click", () => navigateMonth(-1))
  nextMonthBtn.addEventListener("click", () => navigateMonth(1))
  todayBtn.addEventListener("click", goToToday)

  taskForm.addEventListener("submit", handleSaveTask)
  closeModalBtn.addEventListener("click", closeModal)
  cancelBtn.addEventListener("click", closeModal)

  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal()
  })

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
      closeModal()
    }
  })
}

function navigateMonth(direction) {
  currentDate.setMonth(currentDate.getMonth() + direction)
  renderMonth()
}

// Ir al mes actual
function goToToday() {
  currentDate = new Date()
  renderMonth()
}

function getMonthDays(year, month) {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  // Obtener el día de la semana del primer día (0 = domingo, 1 = lunes, etc.)
  let startDay = firstDay.getDay()
  // Ajustar para que la semana empiece en lunes
  startDay = startDay === 0 ? 6 : startDay - 1

  const days = []

  // Días del mes anterior
  const prevMonthLastDay = new Date(year, month, 0).getDate()
  for (let i = startDay - 1; i >= 0; i--) {
    days.push({
      date: new Date(year, month - 1, prevMonthLastDay - i),
      otherMonth: true,
    })
  }

  // Días del mes actual
  for (let i = 1; i <= lastDay.getDate(); i++) {
    days.push({
      date: new Date(year, month, i),
      otherMonth: false,
    })
  }

  // Días del mes siguiente para completar la grilla
  const remainingDays = 42 - days.length // 6 filas x 7 días
  for (let i = 1; i <= remainingDays; i++) {
    days.push({
      date: new Date(year, month + 1, i),
      otherMonth: true,
    })
  }

  return days
}

function renderMonth() {
  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  // Actualizar etiqueta del mes
  const monthNames = [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ]
  currentMonthLabel.textContent = `${monthNames[month]} ${year}`

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const days = getMonthDays(year, month)

  let html = ""

  for (const dayInfo of days) {
    const dateKey = formatDateKey(dayInfo.date)
    const isToday = dayInfo.date.getTime() === today.getTime()
    const dayTasks = tasks.filter((t) => t.date === dateKey)
    const pendingCount = dayTasks.filter((t) => !t.completed).length

    let tasksHtml = ""
    const maxVisible = 3

    for (let i = 0; i < Math.min(dayTasks.length, maxVisible); i++) {
      const task = dayTasks[i]
      tasksHtml += `
        <div class="task-item ${task.completed ? "completed" : ""}" onclick="event.stopPropagation(); toggleTask(${task.id})">
          <div class="task-checkbox">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M20 6L9 17l-5-5"/>
            </svg>
          </div>
          <span class="task-text">${escapeHtml(task.text)}</span>
        </div>
      `
    }

    if (dayTasks.length > maxVisible) {
      tasksHtml += `<span class="more-tasks">+${dayTasks.length - maxVisible} más</span>`
    }

    html += `
      <div class="day-cell ${isToday ? "today" : ""} ${dayInfo.otherMonth ? "other-month" : ""}" 
           onclick="openModal('${dateKey}')">
        <div class="day-cell-header">
          <span class="day-number">${dayInfo.date.getDate()}</span>
          ${pendingCount > 0 ? `<span class="task-count">${pendingCount} pendiente${pendingCount > 1 ? "s" : ""}</span>` : ""}
        </div>
        <div class="day-tasks">
          ${tasksHtml}
        </div>
      </div>
    `
  }

  calendarGrid.innerHTML = html
}

function openModal(date, taskId = null) {
  taskDateInput.value = date
  taskIdInput.value = ""
  taskInput.value = ""

  // Actualizar título con la fecha
  const displayDate = formatDisplayDate(date)
  modalTitle.innerHTML = `Tareas <span class="modal-date">${displayDate}</span>`

  // Renderizar lista de tareas existentes
  renderModalTasks(date)

  modal.classList.add("active")
  taskInput.focus()
}

function renderModalTasks(date) {
  const dayTasks = tasks.filter((t) => t.date === date)

  // Buscar o crear el contenedor de tareas del modal
  let tasksContainer = document.querySelector(".modal-tasks")

  if (!tasksContainer) {
    tasksContainer = document.createElement("div")
    tasksContainer.className = "modal-tasks"
    document.querySelector(".modal-header").after(tasksContainer)
  }

  if (dayTasks.length === 0) {
    tasksContainer.innerHTML = `<div class="empty-tasks">No hay tareas para este día</div>`
    return
  }

  let html = ""
  for (const task of dayTasks) {
    html += `
      <div class="modal-task-item ${task.completed ? "completed" : ""}">
        <div class="task-checkbox" onclick="toggleTask(${task.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M20 6L9 17l-5-5"/>
          </svg>
        </div>
        <span class="task-text">${escapeHtml(task.text)}</span>
        <button class="task-delete" onclick="deleteTask(${task.id})" aria-label="Eliminar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
    `
  }

  tasksContainer.innerHTML = html
}

// Cerrar modal
function closeModal() {
  modal.classList.remove("active")
  taskForm.reset()
}

// Guardar tarea
function handleSaveTask(e) {
  e.preventDefault()

  const text = taskInput.value.trim()
  const date = taskDateInput.value

  if (!text) return

  // Nueva tarea
  tasks.push({
    id: Date.now(),
    text: text,
    date: date,
    completed: false,
  })

  saveTasks()
  renderMonth()
  renderModalTasks(date)
  taskInput.value = ""
  taskInput.focus()
}

// Alternar estado de completado
function toggleTask(id) {
  const task = tasks.find((t) => t.id === id)
  if (task) {
    task.completed = !task.completed
    saveTasks()
    renderMonth()
    renderModalTasks(task.date)
  }
}

// Eliminar tarea
function deleteTask(id) {
  const task = tasks.find((t) => t.id === id)
  const date = task?.date
  tasks = tasks.filter((t) => t.id !== id)
  saveTasks()
  renderMonth()
  if (date) {
    renderModalTasks(date)
  }
}

// Escapar HTML
function escapeHtml(text) {
  const div = document.createElement("div")
  div.textContent = text
  return div.innerHTML
}
