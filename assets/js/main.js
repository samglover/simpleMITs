/* exported changeStatus, delTask, clearCompleted, clearAll */
/* global closeModal, addDragHandlers, loadTasks, saveTasks, clearTasks */

// Waits for the document to load before doing things.
if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", () => {
		addEventListeners();
		focusAddTaskInput();
	});
} else {
	addEventListeners();
	focusAddTaskInput();
}

function addEventListeners() {
	document.getElementById('add-task-form').addEventListener('submit', saveTask);
}

function focusAddTaskInput() {
	document.getElementById('add-task-input').focus();
}

const taskList = document.getElementById('task-list');
const defaultAddTaskInputLabel = document.querySelector('#add-task-form label').textContent;
const defaultAddTaskInputPlaceholder = document.querySelector('#add-task-form input').getAttribute('placeholder');

function listMITs(preserveFocus = true) {
	const active = document.activeElement;
	let focusTarget = null;

	if (preserveFocus && active) {
		const activeTask = active.closest('.task');
		let selector = null;

		if (active.classList.contains('task-description')) {
			selector = '.task-description';
		} else if (active.classList.contains('task-checkbox')) {
			selector = '.task-checkbox';
		} else if (active.classList.contains('task-delete')) {
			selector = '.task-delete';
		} else if (active.classList.contains('task-grab-handle')) {
			selector = '.task-grab-handle';
		}

		if (activeTask && selector) {
			focusTarget = {
				taskId: activeTask.id,
				selector
			};
		}
	}

	// Clears the task list.
	taskList.replaceChildren();

	let mits = fetchMITs();
	
	// Outputs the task list.
	for (let i = 0; i < mits.length; i++) {
		let id = mits[i].id;

		const task = document.createElement('li');
		task.id = id;
		task.classList.add('task');

		const completed = true === mits[i].completed;
		if (completed) task.classList.add('completed');

		// Adds a label if the task is more than 1 day (24 hours) old.
		let taskAge = '';
		let taskDate  = new Date(mits[i].date);
		let thisDate  = new Date();
		let timeDiff  = thisDate.getTime() - taskDate.getTime();
		let daysOld   = Math.floor(timeDiff / (1000 * 3600 * 24));

		if (daysOld > 0) {
			let days = daysOld > 1 ? 'days' : 'day';
			taskAge  = '<span class="task-age">' + daysOld + ' ' + days + ' old</span>';
		}

		task.innerHTML = `
			<div class="task-grab-handle" role="button" tabindex="0" aria-describedby="reorder-instructions">
				<span class="screen-reader-text">Reorder task ${i + 1}</span>
			</div>
			<button class="task-checkbox" role="checkbox" aria-checked="${completed}" aria-labelledby="task-${id}-number task-${id}-desc" onclick="changeStatus('${id}')">
				<span id="task-${id}-number" class="number" aria-hidden="true">${i + 1}</span>
				<span class="check" aria-hidden="true"></span>
			</button>
			<div class="task-description-col">
				<span id="task-${id}-desc" class="task-description" contenteditable="plaintext-only" tabindex="0"></span>${taskAge}
			</div>        
			<button class="task-delete" onclick="delTask('${id}')">
				<span class="screen-reader-text">Delete task ${i + 1}</span>
			</button>
		`;
		task.querySelector('.task-description').textContent = mits[i].description.trim();

		taskList.append(task);
	}
	
	let tasks = taskList.childNodes;
	tasks.forEach((task) => {
		addDragHandlers(task);
		addEditHandlers(task);      
	});

	if (focusTarget) {
		const restoredTask = Array.from(taskList.querySelectorAll('.task'))
			.find((task) => task.id === focusTarget.taskId);
		const restoredControl = restoredTask?.querySelector(focusTarget.selector);

		restoredControl?.focus({ preventScroll: true });
	}

	addTaskInputLabel();
}


/**
	* Fetches, validates, and sorts MITs from storage.
	* 
	* @return array Sorted array of MITs (empty if there are none).
	*/
function fetchMITs() {
	return sortMITs(validateMITs(loadTasks()));
}


/**
	* Validates MIT objects and removes entries with invalid properties.
	*
	* A valid MIT must have:
	* - `id` as a UUID string
	* - `date` as a valid ISO-8601 UTC timestamp string
	* - `completed` as a boolean value
	*
	* Legacy `status` values are normalized to `completed`:
	* - `completed` => true
	* - empty string / null / undefined => false
	*
	* @param {Array} mits Array of MIT objects.
	* @return {Array} Filtered array containing only valid MIT objects.
	*/
function validateMITs(mits) {
	const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
	const isoTimestampRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

	return mits.reduce((validMITs, task) => {
		if (!task || 'object' !== typeof task) return validMITs;

		// Checks task.id
		if ('string' !== typeof task.id) return validMITs;
		if (!uuidRegex.test(task.id)) return validMITs;

		// Checks task.date
		if ('string' !== typeof task.date) return validMITs;
		if (!isoTimestampRegex.test(task.date)) return validMITs;

		const parsedDate = new Date(task.date);
		if (Number.isNaN(parsedDate.getTime())) return validMITs;

		let completed;
		const hasCompletedProperty = Object.prototype.hasOwnProperty.call(task, 'completed');

		// Checks task.completed, or normalizes from legacy task.status.
		if (hasCompletedProperty) {
			if ('boolean' !== typeof task.completed) return validMITs;
			completed = task.completed;
		} else if ('completed' === task.status) {
			completed = true;
		} else if (null == task.status || '' === task.status) {
			completed = false;
		} else {
			return validMITs;
		}

		validMITs.push({
			...task,
			completed
		});

		return validMITs;
	}, []);
}


/**
	* Sorts completed tasks to the end of the parsedMITs object.
	* 
	* @param {Array} mits Array of MIT objects.
	* @return array Sorted array of MIT objects (empty if there are none).
*/
function sortMITs(mits) {
	// Sorts completed tasks to the end of the list .
	mits.sort(function(a, b) {
		const completedA = true === a.completed ? 1 : 0;
		const completedB = true === b.completed ? 1 : 0;
		return completedA - completedB;
	});

	return mits;
}


/**
	* Handles saving new tasks entered into the #new-task-form.
	* 
	* @param {*} event
	*/
function saveTask(event) {
	event.preventDefault();
	let taskDesc = document.getElementById('add-task-input').value;
	if (!taskDesc) return;
	let mits = fetchMITs();
	let newTask = {
		id: chance.guid(),
		date: new Date(),
		description: taskDesc,
		completed: false
	}
	mits.push(newTask);
	saveTasks(mits);
	document.getElementById('add-task-form').reset();
	listMITs();
}


/**
	* Handles completing and uncompleting tasks.
	* 
	* @param {string} id The task's `id` attribute.
	*/
function changeStatus(id) {
	let mits = fetchMITs();
	let thisMIT;

	for (let i = 0; i < mits.length; i++) {
		if (mits[i].id == id) thisMIT = mits[i];
	}

	// The task may have been deleted on another device.
	if (!thisMIT) return listMITs();

	thisMIT.completed = !thisMIT.completed;
	saveTasks(mits);
	
	taskList.classList.add('a-task-just-changed-status');
	
	listMITs();

	// Re-rendering replaces the checkbox, so return focus to it. Keyboard and
	// screen reader users keep their place and hear the new state.
	document.getElementById(`task-${id}-number`).closest('.task-checkbox').focus();
	
	const controller = new AbortController();
	const checkboxes = taskList.querySelectorAll('.task-checkbox');

	const clearStatusClass = () => {
		taskList.classList.remove('a-task-just-changed-status');
		controller.abort();
	};

	checkboxes.forEach((checkbox) => {
		checkbox.addEventListener('pointerleave', clearStatusClass, {
			once: true,
			signal: controller.signal
		});
	});
}


/**
	* Updates the task description.
	* 
	* @param {Object} task Task node.
	* @param {string} taskDescText The new task description.
	*/
function updateDescription(task, taskDescText) {
	const taskId = task.id;
	let mits = fetchMITs();
	let thisMIT;

	for (let i = 0; i < mits.length; i++) {
		if (mits[i].id == taskId) thisMIT = mits[i];
	}

	// The task may have been deleted on another device.
	if (!thisMIT) return listMITs();

	thisMIT.description = taskDescText.trim();
	saveTasks(mits);
	listMITs(false);
}


/**
	* Handles deleting tasks by clicking on the X.
	* 
	* @param {string} id The task's `id` attribute.
	*/
function delTask(id) {
	let /** @type {Array} */ mits = fetchMITs();
	for (let i = 0; i < mits.length; i++) {
		if (mits[i].id == id) mits.splice(i, 1);
	}
	saveTasks(mits);
	listMITs();
}


/**
	* Handles clearing all completed tasks at once, if there are two or more.
	*/
function clearCompleted() {
	let /** @type {Array} */ mits = fetchMITs();
	mits = mits.filter((task) => true !== task.completed);
	saveTasks(mits);
	closeModal();
	listMITs();
}


/**
	* Clears all tasks and the local storage.
	*/
function clearAll() {
	clearTasks();
	closeModal();
	listMITs();
}


/**
	* Handles task editing.
	* 
	* @param {Object} task Task node.
	*/
function addEditHandlers(task) {
	const taskDesc = task.querySelector('.task-description');
	
	taskDesc.addEventListener('focusin', () => {
		const originalDesc = taskDesc.textContent;

		const cleanupEditHandlers = () => {
			taskDesc.removeEventListener('focusout', saveNewDesc);
			taskDesc.removeEventListener('keydown', handleKeyDown);
		}

		const saveNewDesc = () => {
			cleanupEditHandlers();
			updateDescription(task, taskDesc.textContent);
		};
		
		const handleKeyDown = (event) => {
			// Escape cancels edits, restores the original description, and removes event listeners and focus
			if ('Escape' === event.code) {
				event.preventDefault();
				taskDesc.textContent = originalDesc;
				cleanupEditHandlers();
				taskDesc.blur();
			}

			// Save the edit and continue in the task's native keyboard tab order.
			if ('Tab' === event.code) {
				event.preventDefault();
				cleanupEditHandlers();
				updateDescription(task, taskDesc.textContent);

				const updatedTask = Array.from(taskList.querySelectorAll('.task'))
					.find((candidate) => candidate.id === task.id);
				const nextControl = event.shiftKey
					? updatedTask?.querySelector('.task-checkbox')
					: updatedTask?.querySelector('.task-delete');

				nextControl?.focus();
			}

			// Enter commits unless Shift+Enter is used for a new line
			if ('Enter' === event.code) {
				if (true === event.shiftKey) return;
				event.preventDefault();
				saveNewDesc();
				taskDesc.blur();
			}
		};
		
		taskDesc.addEventListener('focusout', saveNewDesc);
		taskDesc.addEventListener('keydown', handleKeyDown);
	});
}


/**
	* Sets the new-task field label based on the number of incomplete tasks.
	*/
function addTaskInputLabel() {
	let addTaskInput = document.querySelector('#add-task-form input');
	let addTaskInputLabel = document.querySelector('#add-task-form label');
	let incompleteTasks = taskList.querySelectorAll('.task:not(.completed)').length;
	let inputPlaceholder = defaultAddTaskInputPlaceholder;
	let inputLabelText = addTaskInputLabel.textContent;

	if (incompleteTasks > 0) inputPlaceholder = 'Add another important task';
	if (incompleteTasks <= 4) {
		switch (incompleteTasks) {
			case 0:
				inputLabelText = defaultAddTaskInputLabel;
				break;
			case 1:
				inputLabelText = 'What\'s the next important thing you could do today?';
				break;
			case 2:
				inputLabelText = 'What\'s another important thing you could do today?';
				break;
			case 3:
			case 4:
				inputLabelText = 'Need to make sure you get something else done today?';
				break;
		}
	} else {
		inputLabelText = 'That\'s probably enough for today, but you can add more if you really want to.';
		inputPlaceholder = 'Add another task';
	}

	addTaskInputLabel.textContent = inputLabelText;
	addTaskInput.setAttribute('placeholder', inputPlaceholder);
}