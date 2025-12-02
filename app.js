// app.js - Version 2.1 - Wiki Implementation

console.log('🚀 Synaapz v2.3 LOADED - Modern Editor Active');

// Sidebar state
let sidebarMinimized = false;

/**
 * Toggle sidebar minimize/expand
 */
function toggleSidebar() {
    const toggleIcon = document.getElementById('toggle-icon');
    
    sidebarMinimized = !sidebarMinimized;
    
    if (sidebarMinimized) {
        // Minimize - use CSS class
        document.body.classList.add('sidebar-minimized');
        toggleIcon.className = 'fa-solid fa-angles-right';
    } else {
        // Expand - remove CSS class
        document.body.classList.remove('sidebar-minimized');
        toggleIcon.className = 'fa-solid fa-angles-left';
    }
}

// Define the content and title for each page route
const pageRoutes = {
    'nav-home': {
        title: '',
        content: `<div id="home-container"></div>`
    },
    'nav-search': {
        title: '',
        content: `<div id="search-container"></div>`
    },
    'nav-data': {
        title: '',
        content: `<div id="data-management-container"></div>`
    },
    'nav-tasks': {
        title: '',
        content: `<div id="tasks-table-container" style="margin: 0; padding: 0;"></div>` // Will be dynamically populated
    },
    'nav-projects': {
        title: '',
        content: `<div id="projects-kanban-container"></div>`
    },
    'nav-wiki': {
        title: '',
        content: `<div id="wiki-container"></div>`
    },
    'nav-faq-quicklinks': {
        title: '',
        content: `<div id="faq-quicklinks-container"></div>`
    },
    'nav-faq-quickinfo': {
        title: '',
        content: `<div id="faq-quickinfo-container"></div>`
    },
    'nav-faq-logs': {
        title: '',
        content: `<div id="faq-logs-container"></div>`
    },
    'nav-trash': {
        title: '',
        content: `<div id="trash-container"></div>`
    },
    'nav-settings': {
        title: 'Admin Settings',
        content: `
            <div class="admin-tabs">
                <button class="admin-tab-button active" data-tab="general">General</button>
                <button class="admin-tab-button" data-tab="task-table">Customize Task Table</button>
                <button class="admin-tab-button" data-tab="data-model">Customize Data Model</button>
            </div>
            <div id="admin-content-area">
                <!-- Content will be dynamically loaded here -->
            </div>
        `
    }
};

const mainContent = document.getElementById('main-content');
const navItems = document.querySelectorAll('.nav-item');
let columnSettings = []; // Global variable to hold column state
let categoryLookups = []; // Global variable to hold categories for subcategory dropdowns
let currentLookupTable = 'categories'; // Default lookup table to display

// Global variables for tasks table
let allTasks = [];
let filteredTasks = [];
let lookupData = {};
let currentSortColumn = null;
let currentSortDirection = 'asc';
let activeFilters = {}; // {column_name: selected_value}
let currentView = 'table'; // 'table' or 'kanban'
let hideCompletedProjects = false;
let hideCompletedTasks = false;
let generalSearchTerm = '';

/**
 * Renders the content for the selected page.
 */
function renderPage(pageId) {
    const route = pageRoutes[pageId];
    if (!route) return;

    // 1. Update the main content area
    mainContent.innerHTML = `
        <h2>${route.title}</h2>
        ${route.content}
    `;

    // 2. Manage the active navigation state
    navItems.forEach(item => {
        item.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');

    // 3. SPECIAL CASE: Admin Page Initialization
    if (pageId === 'nav-settings') {
        setTimeout(setupAdminPage, 0); 
    }
    
    // 4. SPECIAL CASE: Tasks Table Page Initialization
    if (pageId === 'nav-tasks') {
        setTimeout(initializeTasksTable, 0);
    }
    
    // 5. SPECIAL CASE: Projects Kanban Page Initialization
    if (pageId === 'nav-projects') {
        setTimeout(initializeProjectsKanban, 0);
    }
    
    // 6. SPECIAL CASE: Home Page Initialization
    if (pageId === 'nav-home') {
        setTimeout(initializeHomePage, 0);
    }
    
    // 7. SPECIAL CASE: Search Page Initialization
    if (pageId === 'nav-search') {
        setTimeout(initializeSearchPage, 0);
    }
    
    // 8. SPECIAL CASE: Wiki Page Initialization
    if (pageId === 'nav-wiki') {
        setTimeout(initializeWikiPage, 0);
    }
    
    // Initialize FAQ pages with wiki-style editor
    if (pageId === 'nav-faq-quicklinks') {
        setTimeout(() => initializeFAQPage('quicklinks', 'Quick Links'), 0);
    } else if (pageId === 'nav-faq-quickinfo') {
        setTimeout(() => initializeFAQPage('quickinfo', 'Quick Info'), 0);
    } else if (pageId === 'nav-faq-logs') {
        setTimeout(() => initializeFAQPage('logs', 'Logs'), 0);
    }
    
    // Initialize Trash page
    if (pageId === 'nav-trash') {
        setTimeout(initializeTrashPage, 0);
    }
    
    // Initialize Data Management page
    if (pageId === 'nav-data') {
        setTimeout(initializeDataManagementPage, 0);
    }
}

/**
 * Initialize the event listeners for all navigation links.
 */
function initializeNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', (event) => {
            event.preventDefault(); 
            const pageId = item.id;
            renderPage(pageId);
        });
    });

    // Load the initial page content (Home) on load
    renderPage('nav-home');
}

document.addEventListener('DOMContentLoaded', initializeNavigation);


// ========================================================================
//                           ADMIN SETTINGS LOGIC 
// ========================================================================

function setupAdminPage() {
    const tabButtons = document.querySelectorAll('.admin-tab-button');
    tabButtons.forEach(button => {
        button.addEventListener('click', (event) => {
            document.querySelectorAll('.admin-tabs .admin-tab-button').forEach(btn => btn.classList.remove('active'));
            event.target.classList.add('active');
            renderAdminTab(event.target.dataset.tab);
        });
    });

    renderAdminTab('general');
}

function renderAdminTab(tabName) {
    const contentArea = document.getElementById('admin-content-area');
    contentArea.innerHTML = ''; 

    if (tabName === 'task-table') {
        fetchColumnSettings();
    } else if (tabName === 'data-model') {
        fetch('/api/lookups')
            .then(res => res.json())
            .then(data => {
                categoryLookups = data.categories || [];
                setupDataModelCustomization(contentArea);
            })
            .catch(error => {
                contentArea.innerHTML = `<p style="color:red;">Error loading lookup data: ${error.message}</p>`;
                console.error('Error fetching lookups for Data Model:', error);
            });
    } else { // 'general'
        contentArea.innerHTML = `
            <h3>General Settings</h3>
            <div class="page-placeholder">
                <p>General application settings will be placed here.</p>
            </div>
        `;
    }
}


// --- 1. Customize Task Table (Column Visibility, Ordering, CRUD) ---

/**
 * Fetches column settings from the backend API.
 */
function fetchColumnSettings() {
    const contentArea = document.getElementById('admin-content-area');
    contentArea.innerHTML = '<h3>Customize Task Table</h3><p>Loading settings...</p>';

    fetch('/api/admin/columns')
        .then(response => response.json())
        .then(data => {
            columnSettings = data; 
            renderColumnCustomizationUI(data);
        })
        .catch(error => {
            contentArea.innerHTML = `<p style="color:red;">Error loading column settings: ${error.message}</p>`;
            console.error('Error fetching column settings:', error);
        });
}

/**
 * Renders the UI for column customization, including drag-and-drop.
 */
function renderColumnCustomizationUI(columns) {
    const contentArea = document.getElementById('admin-content-area');
    
    let html = `<h3>Customize Task Table</h3>`;
    html += `<p>Drag and drop items to reorder columns. Toggle visibility and edit the display name.</p>`;
    html += `<p style="color: #dc3545; font-weight: 500;"><i class="fa-solid fa-lock"></i> Locked columns (Task ID, Task Name, Status) are always visible and cannot be hidden.</p>`;
    html += `<p style="color: #007bff; font-weight: 500;"><i class="fa-solid fa-filter"></i> Select up to 5 columns to enable filtering in Tasks Table (currently: <span id="filterable-count">0</span>/5)</p>`;
    
    // Add New Column Section
    html += `
        <div style="background-color: #f7f9fb; padding: 15px; border-radius: 4px; margin-bottom: 20px; border: 1px solid #e0e0e0;">
            <div style="display: flex; align-items: center;">
                <input type="text" id="new-column-name" placeholder="New Column Display Name" style="padding: 8px; margin-right: 10px; border: 1px solid #ccc; border-radius: 4px; flex-grow: 1;">
                <button class="save-button" style="margin-top: 0; padding: 8px 15px; font-size: 1em; background-color: #28a745;" 
                        onclick="addNewColumn()">Add New Column</button>
            </div>
            <small style="color: #6c757d;">You can add up to 10 custom text fields.</small>
        </div>
    `;


    html += `<div id="column-list" class="sortable-list">`;

    // Sort columns by sort_order for initial rendering
    columns.sort((a, b) => a.sort_order - b.sort_order);

    columns.forEach(col => {
        const isDefault = col.is_default === 1;
        const isLocked = col.is_locked === 1;
        const checked = col.is_visible ? 'checked' : '';
        const filterableChecked = col.is_filterable ? 'checked' : '';
        const disabled = isLocked ? 'disabled' : '';
        const lockedClass = isDefault ? 'settings-list-item-default' : '';

        html += `
            <div class="settings-list-item ${lockedClass}" data-column="${col.column_name}" draggable="true">
                <i class="fa-solid fa-grip-lines handle" style="cursor: grab; margin-right: 10px; color: ${isDefault ? 'var(--secondary-color)' : 'var(--primary-color)'};"></i>
                
                <!-- Display Name Input -->
                <input type="text" value="${col.display_name}" data-field="display_name" data-column="${col.column_name}" 
                       style="flex-grow: 1; margin-right: 10px; padding: 5px; border: 1px solid #ccc; border-radius: 3px;"
                       onchange="handleColumnNameChange(this)">

                <!-- Column Info -->
                <span class="column-label" style="width: 120px; text-align: right; color: #6c757d; font-size: 0.8em; margin-right: 15px;">
                    ${isLocked ? 'LOCKED' : (isDefault ? 'Default' : 'Custom')} (${col.column_type})
                </span>

                <!-- Visibility Toggle -->
                <label style="margin-right: 15px; display: flex; align-items: center; white-space: nowrap;">
                    Visible: <input type="checkbox" data-column="${col.column_name}" ${checked} ${disabled} class="column-visibility-toggle" onchange="handleColumnToggle(this)" style="margin-left: 5px;">
                </label>
                
                <!-- Filterable Toggle -->
                <label style="margin-right: 15px; display: flex; align-items: center; white-space: nowrap;">
                    <i class="fa-solid fa-filter" style="margin-right: 5px; color: #007bff;"></i>
                    <input type="checkbox" data-column="${col.column_name}" ${filterableChecked} class="column-filterable-toggle" onchange="handleFilterableToggle(this)" style="margin-left: 5px;">
                </label>
                
                <!-- Delete Button / Lock Icon -->
                ${isLocked ? 
                    `<i class="fa-solid fa-lock" style="color: var(--secondary-color); width: 80px; text-align: center;" title="Locked columns cannot be hidden or deleted."></i>`
                    : (!isDefault && col.is_visible === 0 ? 
                        `<button class="delete-button" style="background-color: #ffc107; padding: 5px 10px; font-size: 0.9em;"
                                 onclick="deleteColumn('${col.column_name}')">Reset Slot</button>`
                        : isDefault ?
                        `<button class="delete-button" style="background-color: #6c757d; padding: 5px 10px; font-size: 0.9em;"
                                 onclick="deleteColumn('${col.column_name}')">Hide</button>`
                        :
                        `<button class="delete-button" style="background-color: #dc3545; padding: 5px 10px; font-size: 0.9em;"
                                 onclick="deleteColumn('${col.column_name}')">Hide</button>`
                    )
                }
            </div>
        `;
    });
    
    html += `</div>`;
    html += `<button class="save-button" id="save-column-settings">Save All Changes & Order</button>`;
    
    contentArea.innerHTML = html;
    
    // Update filterable count
    updateFilterableCount();
    
    // Attach event listeners after rendering
    document.getElementById('save-column-settings').addEventListener('click', saveColumnSettings);
    setupDragAndDrop();
}

/**
 * Handles the filterable checkbox toggle and updates the global state.
 */
function handleFilterableToggle(checkbox) {
    const columnName = checkbox.dataset.column;
    const isChecked = checkbox.checked;
    const col = columnSettings.find(c => c.column_name === columnName);
    
    if (col) {
        // Count current filterable columns
        const currentFilterableCount = columnSettings.filter(c => c.is_filterable === 1).length;
        
        if (isChecked && currentFilterableCount >= 5) {
            alert('Maximum 5 columns can be filterable. Please uncheck another column first.');
            checkbox.checked = false;
            return;
        }
        
        col.is_filterable = isChecked ? 1 : 0;
        updateFilterableCount();
    }
}

/**
 * Updates the filterable count display
 */
function updateFilterableCount() {
    const count = columnSettings.filter(c => c.is_filterable === 1).length;
    const countElement = document.getElementById('filterable-count');
    if (countElement) {
        countElement.textContent = count;
        countElement.style.color = count >= 5 ? '#dc3545' : '#28a745';
    }
}

/**
 * Handles the column display name change and updates the global state.
 */
function handleColumnNameChange(input) {
    const columnName = input.dataset.column;
    const col = columnSettings.find(c => c.column_name === columnName);
    if (col) {
        col.display_name = input.value.trim();
    }
}

/**
 * Handles the checkbox toggle change and updates the global state.
 */
function handleColumnToggle(checkbox) {
    const columnName = checkbox.dataset.column;
    const isChecked = checkbox.checked;
    const col = columnSettings.find(c => c.column_name === columnName);
    
    if (col) {
        col.is_visible = isChecked ? 1 : 0;
        
        // Update button appearance immediately to reflect state
        const itemElement = checkbox.closest('.settings-list-item');
        const deleteButton = itemElement.querySelector('.delete-button');

        if (!col.is_default && deleteButton) {
            if (isChecked) {
                // Was reset/hidden, now visible again
                deleteButton.textContent = 'Hide';
                deleteButton.style.backgroundColor = '#dc3545';
                deleteButton.onclick = () => deleteColumn(col.column_name);
            } else {
                // Now hidden, can be permanently reset/removed
                deleteButton.textContent = 'Reset Slot';
                deleteButton.style.backgroundColor = '#ffc107';
                deleteButton.onclick = () => deleteColumn(col.column_name);
            }
        }
    }
}

/**
 * Sends a request to the backend to add a new generic column.
 */
function addNewColumn() {
    const nameInput = document.getElementById('new-column-name');
    const newName = nameInput.value.trim();
    
    if (!newName) {
        alert("Please enter a display name for the new column.");
        return;
    }

    fetch('/api/admin/columns/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ display_name: newName })
    })
    .then(response => {
        if (!response.ok) return response.json().then(err => { throw new Error(err.error || 'Failed to add column'); });
        return response.json();
    })
    .then(data => {
        alert(`New column "${data.display_name}" added!`);
        nameInput.value = '';
        fetchColumnSettings(); // Reload the UI
    })
    .catch(error => {
        alert('Error adding column: ' + error.message);
        console.error('Add column error:', error);
    });
}

/**
 * Sends a request to the backend to hide/reset a column.
 */
function deleteColumn(columnName) {
    const col = columnSettings.find(c => c.column_name === columnName);
    
    if (col.is_locked === 1) {
        alert("Locked columns (Task ID, Task Name, Status) cannot be deleted or hidden.");
        return;
    }
    
    let confirmationMessage = '';
    if (col.is_default === 1) {
        confirmationMessage = `Are you sure you want to hide the default column "${col.display_name}"?`;
    } else if (col.is_visible === 1) {
        confirmationMessage = `Are you sure you want to hide the custom column "${col.display_name}"?`;
    } else {
        confirmationMessage = `Are you sure you want to permanently reset the custom field slot for "${col.display_name}"? Any data in this column will remain, but the header will be permanently removed/reset.`;
    }

    if (!confirm(confirmationMessage)) return;

    fetch(`/api/admin/columns/delete/${columnName}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) return response.json().then(err => { throw new Error(err.error || 'Failed to delete column'); });
        return response.json();
    })
    .then(data => {
        alert(data.message);
        fetchColumnSettings(); // Reload the UI
    })
    .catch(error => {
        alert('Error deleting column: ' + error.message);
        console.error('Delete column error:', error);
    });
}


/**
 * Sends the updated column settings (including new order and visibility) to the backend.
 */
function saveColumnSettings() {
    const button = document.getElementById('save-column-settings');
    const originalText = button.textContent;
    button.textContent = 'Saving...';
    button.disabled = true;
    
    const columnListElement = document.getElementById('column-list');
    const updatedSettings = [];
    
    // 1. Determine the new order from the DOM
    Array.from(columnListElement.children).forEach((item, index) => {
        const columnName = item.dataset.column;
        const col = columnSettings.find(c => c.column_name === columnName);
        
        if (col) {
            // Update the state object with the current values from the DOM
            const nameInput = item.querySelector('input[data-field="display_name"]');
            col.display_name = nameInput ? nameInput.value.trim() : col.display_name;
            
            // Visibility might have changed in the checkbox (except for locked columns)
            if (col.is_locked !== 1) {
                const visibilityToggle = item.querySelector('.column-visibility-toggle');
                col.is_visible = visibilityToggle ? (visibilityToggle.checked ? 1 : 0) : col.is_visible;
            }
            
            // Filterable might have changed
            const filterableToggle = item.querySelector('.column-filterable-toggle');
            col.is_filterable = filterableToggle ? (filterableToggle.checked ? 1 : 0) : (col.is_filterable || 0);
            
            // Update the sort_order from the position in the list
            col.sort_order = index;
            
            updatedSettings.push(col);
        }
    });
    
    // 2. Send the updated settings to the backend
    fetch('/api/admin/columns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings)
    })
    .then(response => {
        if (!response.ok) return response.json().then(err => { throw new Error(err.error || 'Failed to save'); });
        return response.json();
    })
    .then(data => {
        alert('Column settings saved successfully!');
        button.textContent = originalText;
        button.disabled = false;
    })
    .catch(error => {
        alert('Error saving column settings: ' + error.message);
        console.error('Save error:', error);
        button.textContent = originalText;
        button.disabled = false;
    });
}


/**
 * Setup drag-and-drop for column reordering.
 */
function setupDragAndDrop() {
    const items = document.querySelectorAll('.settings-list-item');
    let draggedItem = null;

    items.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            draggedItem = item;
            setTimeout(() => {
                item.classList.add('dragging');
            }, 0);
        });

        item.addEventListener('dragend', (e) => {
            setTimeout(() => {
                item.classList.remove('dragging');
                draggedItem = null;
            }, 0);
        });

        item.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        item.addEventListener('drop', (e) => {
            e.preventDefault();
            if (draggedItem !== item) {
                const allItems = [...document.querySelectorAll('.settings-list-item')];
                const draggedIndex = allItems.indexOf(draggedItem);
                const targetIndex = allItems.indexOf(item);

                if (draggedIndex < targetIndex) {
                    item.parentNode.insertBefore(draggedItem, item.nextSibling);
                } else {
                    item.parentNode.insertBefore(draggedItem, item);
                }
            }
        });
    });
}


// --- 2. Customize Data Model (Lookup Tables CRUD) ---

function setupDataModelCustomization(container) {
    // Table Configuration Object
    const tableConfigs = {
        'categories': { name: 'Categories', id_field: 'cat_id', requires_status: true, is_sortable: false, requires_category: false },
        'projects': { name: 'Projects', id_field: 'prj_id', requires_status: true, is_sortable: false, requires_category: false },
        'subcategories': { name: 'Sub-Categories', id_field: 'scat_id', requires_status: true, is_sortable: false, requires_category: true },
        'lkp_status': { name: 'Status Lookup', id_field: 'name', requires_status: false, is_sortable: true, requires_category: false },
        'lkp_priority': { name: 'Priority Lookup', id_field: 'name', requires_status: false, is_sortable: true, requires_category: false },
        'lkp_stage': { name: 'Stage Lookup', id_field: 'name', requires_status: false, is_sortable: true, requires_category: false },
        'lkp_environment': { name: 'Environment Lookup', id_field: 'name', requires_status: true, is_sortable: false, requires_category: false }
    };

    let html = `<h3>Customize Data Model</h3>`;
    html += `<p>Manage lookup tables and reference data used throughout Synaapz.</p>`;

    // Dropdown to select table
    html += `
        <div style="margin-bottom: 20px;">
            <label for="table-selector" style="font-weight: 500; margin-right: 10px;">Select Lookup Table:</label>
            <select id="table-selector" onchange="loadLookupTable(this.value)" style="padding: 8px; border: 1px solid #ccc; border-radius: 4px;">
                ${Object.keys(tableConfigs).map(key => 
                    `<option value="${key}" ${key === currentLookupTable ? 'selected' : ''}>${tableConfigs[key].name}</option>`
                ).join('')}
            </select>
        </div>
    `;

    html += `<div id="lookup-table-content"></div>`;
    container.innerHTML = html;

    // Load the default table
    loadLookupTable(currentLookupTable);
}

// Load and display a specific lookup table
function loadLookupTable(tableName) {
    currentLookupTable = tableName;

    fetch(`/api/data_model/${tableName}`)
        .then(response => {
            if (!response.ok) throw new Error(`Failed to fetch ${tableName}`);
            return response.json();
        })
        .then(data => {
            renderLookupTableCRUD(tableName, data);
        })
        .catch(error => {
            document.getElementById('lookup-table-content').innerHTML = `<p style="color:red;">Error loading ${tableName}: ${error.message}</p>`;
            console.error(`Error fetching ${tableName}:`, error);
        });
}

// Render CRUD interface for a lookup table
function renderLookupTableCRUD(tableName, data) {
    const container = document.getElementById('lookup-table-content');
    
    const tableConfigs = {
        'categories': { name: 'Categories', id_field: 'cat_id', requires_status: true, is_sortable: false, requires_category: false },
        'projects': { name: 'Projects', id_field: 'prj_id', requires_status: true, is_sortable: false, requires_category: false },
        'subcategories': { name: 'Sub-Categories', id_field: 'scat_id', requires_status: true, is_sortable: false, requires_category: true },
        'lkp_status': { name: 'Status Lookup', id_field: 'name', requires_status: false, is_sortable: true, requires_category: false },
        'lkp_priority': { name: 'Priority Lookup', id_field: 'name', requires_status: false, is_sortable: true, requires_category: false },
        'lkp_stage': { name: 'Stage Lookup', id_field: 'name', requires_status: false, is_sortable: true, requires_category: false },
        'lkp_environment': { name: 'Environment Lookup', id_field: 'name', requires_status: true, is_sortable: false, requires_category: false }
    };

    const config = tableConfigs[tableName];
    if (!config) {
        container.innerHTML = `<p style="color:red;">Unknown table: ${tableName}</p>`;
        return;
    }

    const itemType = config.name;
    const idField = config.id_field;
    let html = `<h4>${itemType}</h4>`;

    const requiresStatus = config.requires_status;
    const isSortable = config.is_sortable;
    const requiresCategory = config.requires_category;

    html += `
        <div style="background-color: #e9f5ff; padding: 15px; border-radius: 4px; margin-bottom: 20px;">
            <h5>Add New ${itemType}</h5>
            
            <input type="text" id="${tableName}-new-name" placeholder="Name" style="padding: 8px; margin-right: 10px; border: 1px solid #ccc; border-radius: 4px;">
            
            ${requiresCategory ? `
                <select id="${tableName}-new-category" style="padding: 8px; margin-right: 10px; border: 1px solid #ccc; border-radius: 4px;">
                    <option value="">-- Select Parent Category --</option>
                    ${categoryLookups.map(c => `<option value="${c.cat_id}">${c.name}</option>`).join('')}
                </select>` : ''}

            ${requiresStatus ? `
                <select id="${tableName}-new-status" style="padding: 8px; margin-right: 10px; border: 1px solid #ccc; border-radius: 4px;">
                    <option value="Active">Active</option>
                    <option value="InActive">InActive</option>
                </select>` : ''}

            ${isSortable ? `
                <input type="number" id="${tableName}-new-sort" placeholder="Sort Order" value="99" style="width: 100px; padding: 8px; margin-right: 10px; border: 1px solid #ccc; border-radius: 4px;">` : ''}

            <button class="save-button" style="margin-top: 0; padding: 8px 15px; font-size: 1em;" 
                    onclick="createLookupItem('${tableName}', '${idField}')">Add</button>
        </div>
    `;

    html += `<table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
        <thead>
            <tr style="background-color: #f0f0f0;">
                <th style="padding: 10px; border: 1px solid #ccc; text-align: left;">${idField.toUpperCase()}</th>
                <th style="padding: 10px; border: 1px solid #ccc; text-align: left;">Name</th>
                ${requiresCategory ? '<th style="padding: 10px; border: 1px solid #ccc; text-align: left;">Parent Category</th>' : ''}
                ${requiresStatus ? '<th style="padding: 10px; border: 1px solid #ccc; text-align: left;">Status</th>' : ''}
                ${isSortable ? '<th style="padding: 10px; border: 1px solid #ccc; text-align: left;">Sort</th>' : ''}
                <th style="padding: 10px; border: 1px solid #ccc; text-align: center;">Actions</th>
            </tr>
        </thead>
        <tbody>`;
    
    data.forEach(item => {
        const itemId = item[idField] || item.name; 
        
        html += `
            <tr id="row-${tableName}-${itemId}">
                <td style="padding: 10px; border: 1px solid #ccc; font-family: monospace;">${itemId}</td>
                <td style="padding: 10px; border: 1px solid #ccc;">
                    <input type="text" value="${item.name}" data-field="name" data-id="${itemId}" style="width: 90%; padding: 5px; border: 1px solid #eee; border-radius: 3px;">
                </td>

                ${requiresCategory ? 
                    `<td style="padding: 10px; border: 1px solid #ccc;">
                        <select data-field="category_id" data-id="${itemId}" style="padding: 5px; border: 1px solid #eee; border-radius: 3px;">
                            ${categoryLookups.map(c => 
                                `<option value="${c.cat_id}" ${item.category_id === c.cat_id ? 'selected' : ''}>${c.name}</option>`
                            ).join('')}
                        </select>
                    </td>` : ''}
                
                ${requiresStatus ? 
                    `<td style="padding: 10px; border: 1px solid #ccc;">
                        <select data-field="status" data-id="${itemId}" style="padding: 5px; border: 1px solid #eee; border-radius: 3px;">
                            <option value="Active" ${item.status === 'Active' ? 'selected' : ''}>Active</option>
                            <option value="InActive" ${item.status === 'InActive' ? 'selected' : ''}>InActive</option>
                        </select>
                    </td>` : ''}

                ${isSortable ? 
                    `<td style="padding: 10px; border: 1px solid #ccc;">
                        <input type="number" value="${item.sort_order}" data-field="sort_order" data-id="${itemId}" style="width: 80px; padding: 5px; border: 1px solid #eee; border-radius: 3px;">
                    </td>` : ''}
                
                <td style="padding: 10px; border: 1px solid #ccc; text-align: center;">
                    <button style="background-color: #007bff; color: white; border: none; padding: 5px 10px; cursor: pointer; margin-right: 5px; border-radius: 3px;" 
                            onclick="updateLookupItem('${tableName}', '${idField}', '${itemId}')">Update</button>
                    <button style="background-color: #dc3545; color: white; border: none; padding: 5px 10px; cursor: pointer; border-radius: 3px;" 
                            onclick="deleteLookupItem('${tableName}', '${idField}', '${itemId}')">Delete</button>
                </td>
            </tr>
        `;
    });

    html += `</tbody></table>`;
    container.innerHTML = html;
}

// CRUD: Create
function createLookupItem(tableName, idField) {
    const nameInput = document.getElementById(`${tableName}-new-name`);
    const statusSelect = document.getElementById(`${tableName}-new-status`);
    const sortInput = document.getElementById(`${tableName}-new-sort`);
    const categorySelect = document.getElementById(`${tableName}-new-category`);

    if (!nameInput.value.trim()) {
        alert("Name cannot be empty.");
        return;
    }
    if (categorySelect && !categorySelect.value) {
        alert("Please select a Parent Category.");
        return;
    }
    
    const newItem = {
        name: nameInput.value,
        status: statusSelect ? statusSelect.value : undefined,
        sort_order: sortInput ? parseInt(sortInput.value) : undefined,
        category_id: categorySelect ? categorySelect.value : undefined
    };

    fetch(`/api/data_model/${tableName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
    })
    .then(response => {
        if (!response.ok) return response.json().then(err => { throw new Error(err.error || 'Failed to create item'); });
        return response.json();
    })
    .then(() => {
        nameInput.value = '';
        if (statusSelect) statusSelect.value = 'Active';
        if (sortInput) sortInput.value = 99;
        if (categorySelect) categorySelect.value = '';
        loadLookupTable(tableName); 
    })
    .catch(error => {
        alert('Error creating item: ' + error.message);
        console.error('Create error:', error);
    });
}

// CRUD: Update
function updateLookupItem(tableName, idField, itemId) {
    const row = document.getElementById(`row-${tableName}-${itemId}`);
    const name = row.querySelector(`input[data-field="name"]`).value;
    const statusElement = row.querySelector(`select[data-field="status"]`);
    const sortElement = row.querySelector(`input[data-field="sort_order"]`);
    const categoryElement = row.querySelector(`select[data-field="category_id"]`);

    const updatedItem = { 
        name, 
        status: statusElement ? statusElement.value : undefined,
        sort_order: sortElement ? parseInt(sortElement.value) : undefined,
        category_id: categoryElement ? categoryElement.value : undefined
    };

    fetch(`/api/data_model/${tableName}/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem)
    })
    .then(response => {
        if (!response.ok) return response.json().then(err => { throw new Error(err.error || 'Failed to update item'); });
        alert('Item updated successfully! Reloading...');
        loadLookupTable(tableName); 
    })
    .catch(error => {
        alert('Error updating item: ' + error.message);
        console.error('Update error:', error);
    });
}

// CRUD: Delete
function deleteLookupItem(tableName, idField, itemId) {
    if (!confirm(`Are you sure you want to delete this item (${itemId})? This action cannot be undone.`)) return;

    fetch(`/api/data_model/${tableName}/${itemId}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) return response.json().then(err => { throw new Error(err.error || 'Failed to delete item'); });
        
        document.getElementById(`row-${tableName}-${itemId}`).remove();
        alert('Item deleted successfully!');
        if (tableName === 'categories') {
            loadLookupTable(tableName); 
        }
    })
    .catch(error => {
        alert('Error deleting item: ' + error.message);
        console.error('Delete error:', error);
    });
}


// ========================================================================
//                        TASKS TABLE VIEW
// ========================================================================

/**
 * Initialize the Tasks Table page
 */
function initializeTasksTable() {
    const container = document.getElementById('tasks-table-container');
    container.innerHTML = '<p>Loading tasks...</p>';
    
    // Fetch both column settings and tasks data
    Promise.all([
        fetch('/api/admin/columns').then(r => r.json()),
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/lookups').then(r => r.json())
    ])
    .then(([columns, tasks, lookups]) => {
        columnSettings = columns.filter(c => c.is_visible === 1).sort((a, b) => a.sort_order - b.sort_order);
        allTasks = tasks;
        filteredTasks = tasks;
        lookupData = lookups;
        renderTasksTable();
    })
    .catch(error => {
        container.innerHTML = `<p style="color:red;">Error loading tasks: ${error.message}</p>`;
        console.error('Error loading tasks table:', error);
    });
}

/**
 * Render the tasks table with search and filters
 */
function renderTasksTable() {
    const container = document.getElementById('tasks-table-container');
    
    if (currentView === 'kanban') {
        renderKanbanView();
        return;
    }
    
    // Get filterable columns
    const filterableColumns = columnSettings.filter(c => c.is_filterable === 1);
    
    let html = `
        <div style="margin-bottom: 20px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
            <button class="save-button" style="margin: 0; padding: 10px 20px; background-color: #6c757d;" onclick="toggleKanbanView()">
                <i class="fa-solid fa-table-columns"></i> Kanban
            </button>
            <button class="save-button" style="margin: 0; padding: 10px 20px;" onclick="openAddTaskModal()">
                <i class="fa-solid fa-plus"></i> Add Task
            </button>
            <input type="text" id="task-search" placeholder="Search tasks..." 
                   style="flex-grow: 1; min-width: 200px; padding: 10px; border: 1px solid #ccc; border-radius: 4px;"
                   oninput="handleTaskSearch(this.value)">
    `;
    
    // Add filter dropdowns inline if there are filterable columns
    if (filterableColumns.length > 0) {
        filterableColumns.forEach(col => {
            const filterValue = activeFilters[col.column_name] || '';
            
            html += `<select onchange="handleFilterChange('${col.column_name}', this.value)" 
                            style="padding: 10px; border: 1px solid #ced4da; border-radius: 4px; min-width: 120px;">`;
            html += `<option value="">${col.display_name}: All</option>`;
            
            // Get unique values for this column
            const uniqueValues = [...new Set(allTasks.map(t => t[col.column_name]).filter(v => v))];
            
            // For lookup columns, get the display names
            uniqueValues.forEach(value => {
                let displayValue = value;
                
                if (col.column_type === 'lookup_projects' && lookupData.projects) {
                    const project = lookupData.projects.find(p => p.prj_id === value);
                    displayValue = project ? project.name : value;
                } else if (col.column_type === 'lookup_categories' && lookupData.categories) {
                    const category = lookupData.categories.find(c => c.cat_id === value);
                    displayValue = category ? category.name : value;
                }
                
                const selected = filterValue === value ? 'selected' : '';
                html += `<option value="${value}" ${selected}>${displayValue}</option>`;
            });
            
            html += `</select>`;
        });
        
        html += `
            <button onclick="clearAllFilters()" 
                    style="padding: 10px 15px; background-color: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; white-space: nowrap;">
                <i class="fa-solid fa-times"></i> Clear
            </button>
        `;
    }
    
    html += `</div>`;
    
    html += `
        <div style="overflow-x: auto; background: white; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <table id="tasks-table" style="width: 100%; border-collapse: collapse; min-width: 800px; table-layout: auto;">
                <thead>
                    <tr style="background-color: #f8f9fa; border-bottom: 2px solid #dee2e6;">
    `;
    
    // Render table headers based on visible columns
    columnSettings.forEach(col => {
        html += `
            <th style="padding: 12px; text-align: left; font-weight: 600; cursor: pointer; user-select: none; position: relative; font-size: 0.9em; resize: horizontal; overflow: auto;"
                onclick="sortTable('${col.column_name}')">
                ${col.display_name}
                <span id="sort-${col.column_name}" style="margin-left: 5px; color: #6c757d; font-size: 0.8em;"></span>
            </th>
        `;
    });
    
    // Add Actions column
    html += `
        <th style="padding: 12px; text-align: center; font-weight: 600; font-size: 0.9em; width: 120px;">
            Actions
        </th>
    `;
    
    html += `
                    </tr>
                </thead>
                <tbody id="tasks-table-body">
    `;
    
    // Render task rows
    if (filteredTasks.length === 0) {
        html += `
            <tr>
                <td colspan="${columnSettings.length}" style="padding: 40px; text-align: center; color: #6c757d;">
                    No tasks found
                </td>
            </tr>
        `;
    } else {
        filteredTasks.forEach(task => {
            html += `<tr style="border-bottom: 1px solid #e9ecef; transition: background-color 0.2s;" 
                         onmouseover="this.style.backgroundColor='#f8f9fa'" 
                         onmouseout="this.style.backgroundColor='white'">`;
            
            columnSettings.forEach(col => {
                const value = formatCellValue(task[col.column_name], col.column_type);
                html += `<td style="padding: 10px; vertical-align: top; font-size: 0.85em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${value}</td>`;
            });
            
            // Add Actions column
            html += `
                <td style="padding: 10px; text-align: center; white-space: nowrap;">
                    <button onclick="editTask(${task.id})" style="padding: 5px 10px; margin-right: 5px; background-color: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.85em;" title="Edit">
                        <i class="fa-solid fa-edit"></i>
                    </button>
                    <button onclick="duplicateTask(${task.id})" style="padding: 5px 10px; margin-right: 5px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.85em;" title="Duplicate">
                        <i class="fa-solid fa-copy"></i>
                    </button>
                    <button onclick="deleteTask(${task.id})" style="padding: 5px 10px; background-color: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.85em;" title="Delete">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            `;
            
            html += `</tr>`;
        });
    }
    
    html += `
                </tbody>
            </table>
        </div>
    `;
    
    html += `
        <div style="margin-top: 15px; color: #6c757d; font-size: 0.9em;">
            Showing ${filteredTasks.length} of ${allTasks.length} tasks
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Format cell value based on column type
 */
function formatCellValue(value, columnType) {
    if (value === null || value === undefined || value === '') {
        return '<span style="color: #adb5bd;">—</span>';
    }
    
    // Handle lookup types - display the name instead of ID
    if (columnType === 'lookup_projects' && lookupData.projects) {
        const project = lookupData.projects.find(p => p.prj_id === value);
        return project ? project.name : value;
    }
    if (columnType === 'lookup_categories' && lookupData.categories) {
        const category = lookupData.categories.find(c => c.cat_id === value);
        return category ? category.name : value;
    }
    if (columnType === 'lookup_status') {
        // Add status badge styling
        const statusColors = {
            'TBD': '#6c757d',
            'In Progress': '#007bff',
            'Done': '#28a745',
            'Waiting': '#ffc107',
            'Cancelled': '#dc3545'
        };
        const color = statusColors[value] || '#6c757d';
        return `<span style="background-color: ${color}; color: white; padding: 4px 8px; border-radius: 3px; font-size: 0.85em; font-weight: 500;">${value}</span>`;
    }
    if (columnType === 'lookup_priority') {
        const priorityColors = {
            'Low': '#28a745',
            'Medium': '#ffc107',
            'High': '#fd7e14',
            'Critical': '#dc3545'
        };
        const color = priorityColors[value] || '#6c757d';
        return `<span style="color: ${color}; font-weight: 500;">${value}</span>`;
    }
    
    // Handle dates
    if (columnType === 'date' && value) {
        try {
            const date = new Date(value);
            return date.toLocaleDateString();
        } catch (e) {
            return value;
        }
    }
    
    return value;
}

/**
 * Handle search input
 */
function handleTaskSearch(searchTerm) {
    searchTerm = searchTerm.toLowerCase().trim();
    
    // Start with all tasks
    let tasks = allTasks;
    
    // Apply filters first
    tasks = applyFilters(tasks);
    
    // Then apply search
    if (searchTerm) {
        filteredTasks = tasks.filter(task => {
            return columnSettings.some(col => {
                const value = task[col.column_name];
                if (value === null || value === undefined) return false;
                return String(value).toLowerCase().includes(searchTerm);
            });
        });
    } else {
        filteredTasks = tasks;
    }
    
    renderTasksTable();
}

/**
 * Handle filter change
 */
function handleFilterChange(columnName, value) {
    if (value) {
        activeFilters[columnName] = value;
    } else {
        delete activeFilters[columnName];
    }
    
    // Apply filters and re-render
    filteredTasks = applyFilters(allTasks);
    renderTasksTable();
}

/**
 * Apply active filters to tasks
 */
function applyFilters(tasks) {
    let filtered = tasks;
    
    Object.keys(activeFilters).forEach(columnName => {
        const filterValue = activeFilters[columnName];
        filtered = filtered.filter(task => task[columnName] === filterValue);
    });
    
    return filtered;
}

/**
 * Clear all filters
 */
function clearAllFilters() {
    activeFilters = {};
    filteredTasks = allTasks;
    renderTasksTable();
}

/**
 * Sort table by column
 */
function sortTable(columnName) {
    // Toggle sort direction if clicking same column
    if (currentSortColumn === columnName) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortColumn = columnName;
        currentSortDirection = 'asc';
    }
    
    // Sort the filtered tasks
    filteredTasks.sort((a, b) => {
        let aVal = a[columnName];
        let bVal = b[columnName];
        
        // Handle null/undefined
        if (aVal === null || aVal === undefined) aVal = '';
        if (bVal === null || bVal === undefined) bVal = '';
        
        // Convert to strings for comparison
        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
        
        if (aVal < bVal) return currentSortDirection === 'asc' ? -1 : 1;
        if (aVal > bVal) return currentSortDirection === 'asc' ? 1 : -1;
        return 0;
    });
    
    // Update sort indicators
    document.querySelectorAll('[id^="sort-"]').forEach(el => {
        el.textContent = '';
    });
    
    const sortIcon = currentSortDirection === 'asc' ? '▲' : '▼';
    const sortElement = document.getElementById(`sort-${columnName}`);
    if (sortElement) {
        sortElement.textContent = sortIcon;
    }
    
    renderTasksTable();
}

// ========================================================================
//                        KANBAN VIEW
// ========================================================================

/**
 * Toggle between table and kanban view
 */
function toggleKanbanView() {
    currentView = currentView === 'table' ? 'kanban' : 'table';
    renderTasksTable();
}

/**
 * Render Kanban view
 */
function renderKanbanView() {
    const container = document.getElementById('tasks-table-container');
    
    // Get all status values from lookup
    const statuses = lookupData.lkp_status || [];
    
    // Get filterable columns
    const filterableColumns = columnSettings.filter(c => c.is_filterable === 1);
    
    let html = `
        <div style="margin-bottom: 20px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
            <button class="save-button" style="margin: 0; padding: 10px 20px; background-color: #6c757d;" onclick="toggleKanbanView()">
                <i class="fa-solid fa-table"></i> Table View
            </button>
            <button class="save-button" style="margin: 0; padding: 10px 20px;" onclick="openAddTaskModal()">
                <i class="fa-solid fa-plus"></i> Add Task
            </button>
            <input type="text" id="task-search" placeholder="Search tasks..." 
                   style="flex-grow: 1; min-width: 200px; padding: 10px; border: 1px solid #ccc; border-radius: 4px;"
                   oninput="handleTaskSearch(this.value)">
    `;
    
    // Add filter dropdowns inline if there are filterable columns
    if (filterableColumns.length > 0) {
        filterableColumns.forEach(col => {
            const filterValue = activeFilters[col.column_name] || '';
            
            html += `<select onchange="handleFilterChange('${col.column_name}', this.value)" 
                            style="padding: 10px; border: 1px solid #ced4da; border-radius: 4px; min-width: 120px;">`;
            html += `<option value="">${col.display_name}: All</option>`;
            
            // Get unique values for this column
            const uniqueValues = [...new Set(allTasks.map(t => t[col.column_name]).filter(v => v))];
            
            // For lookup columns, get the display names
            uniqueValues.forEach(value => {
                let displayValue = value;
                
                if (col.column_type === 'lookup_projects' && lookupData.projects) {
                    const project = lookupData.projects.find(p => p.prj_id === value);
                    displayValue = project ? project.name : value;
                } else if (col.column_type === 'lookup_categories' && lookupData.categories) {
                    const category = lookupData.categories.find(c => c.cat_id === value);
                    displayValue = category ? category.name : value;
                }
                
                const selected = filterValue === value ? 'selected' : '';
                html += `<option value="${value}" ${selected}>${displayValue}</option>`;
            });
            
            html += `</select>`;
        });
        
        html += `
            <button onclick="clearAllFilters()" 
                    style="padding: 10px 15px; background-color: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; white-space: nowrap;">
                <i class="fa-solid fa-times"></i> Clear
            </button>
        `;
    }
    
    html += `</div>`;
    
    html += `
        <div style="display: flex; gap: 15px; overflow-x: auto; padding-bottom: 20px;">
    `;
    
    // Create a column for each status
    statuses.forEach(status => {
        const statusName = status.name;
        const tasksInStatus = filteredTasks.filter(t => t.status_name === statusName);
        
        // Status colors
        const statusColors = {
            'TBD': '#6c757d',
            'In Progress': '#007bff',
            'Done': '#28a745',
            'Waiting': '#ffc107',
            'Cancelled': '#dc3545'
        };
        const headerColor = statusColors[statusName] || '#6c757d';
        
        html += `
            <div class="kanban-column" data-status="${statusName}" 
                 style="min-width: 280px; background-color: #f8f9fa; border-radius: 8px; padding: 10px; flex-shrink: 0;"
                 ondrop="handleKanbanDrop(event)" 
                 ondragover="handleKanbanDragOver(event)">
                
                <div style="background-color: ${headerColor}; color: white; padding: 10px; border-radius: 6px; margin-bottom: 10px; font-weight: 600;">
                    ${statusName} (${tasksInStatus.length})
                </div>
                
                <div class="kanban-cards" style="min-height: 100px;">
        `;
        
        // Render cards for this status
        tasksInStatus.forEach(task => {
            html += renderKanbanCard(task);
        });
        
        html += `
                </div>
            </div>
        `;
    });
    
    html += `</div>`;
    
    html += `
        <div style="margin-top: 15px; color: #6c757d; font-size: 0.9em;">
            Showing ${filteredTasks.length} of ${allTasks.length} tasks
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Render a single Kanban card
 */
function renderKanbanCard(task) {
    const priorityColors = {
        'Low': '#28a745',
        'Medium': '#ffc107',
        'High': '#fd7e14',
        'Critical': '#dc3545'
    };
    
    const priorityColor = priorityColors[task.priority_name] || '#6c757d';
    
    // Get project name if available
    let projectName = '';
    if (task.project_id && lookupData.projects) {
        const project = lookupData.projects.find(p => p.prj_id === task.project_id);
        projectName = project ? project.name : '';
    }
    
    return `
        <div class="kanban-card" 
             draggable="true"
             data-task-id="${task.id}"
             data-current-status="${task.status_name}"
             ondragstart="handleKanbanDragStart(event)"
             onclick="editTask(${task.id})"
             style="background: white; border-radius: 6px; padding: 12px; margin-bottom: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); cursor: pointer; border-left: 4px solid ${priorityColor}; transition: transform 0.2s, box-shadow 0.2s;"
             onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 8px rgba(0,0,0,0.15)'"
             onmouseout="this.style.transform=''; this.style.boxShadow='0 1px 3px rgba(0,0,0,0.1)'">
            
            <div style="font-weight: 600; margin-bottom: 8px; font-size: 0.9em; color: #212529;">
                ${task.title}
            </div>
            
            ${projectName ? `<div style="font-size: 0.8em; color: #6c757d; margin-bottom: 6px;">
                <i class="fa-solid fa-diagram-project"></i> ${projectName}
            </div>` : ''}
            
            ${task.priority_name ? `<div style="font-size: 0.8em; margin-bottom: 6px;">
                <span style="color: ${priorityColor}; font-weight: 500;">
                    <i class="fa-solid fa-flag"></i> ${task.priority_name}
                </span>
            </div>` : ''}
            
            ${task.due_date ? `<div style="font-size: 0.75em; color: #6c757d;">
                <i class="fa-solid fa-calendar"></i> ${new Date(task.due_date).toLocaleDateString()}
            </div>` : ''}
        </div>
    `;
}

/**
 * Handle drag start for Kanban cards
 */
function handleKanbanDragStart(event) {
    const taskId = event.target.dataset.taskId;
    const currentStatus = event.target.dataset.currentStatus;
    event.dataTransfer.setData('taskId', taskId);
    event.dataTransfer.setData('currentStatus', currentStatus);
    event.target.style.opacity = '0.5';
}

/**
 * Handle drag over for Kanban columns
 */
function handleKanbanDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
}

/**
 * Handle drop on Kanban column
 */
function handleKanbanDrop(event) {
    event.preventDefault();
    
    const taskId = event.dataTransfer.getData('taskId');
    const currentStatus = event.dataTransfer.getData('currentStatus');
    
    // Find the column element
    let column = event.target;
    while (column && !column.classList.contains('kanban-column')) {
        column = column.parentElement;
    }
    
    if (!column) return;
    
    const newStatus = column.dataset.status;
    
    // Reset opacity
    document.querySelectorAll('.kanban-card').forEach(card => {
        card.style.opacity = '1';
    });
    
    // If status hasn't changed, do nothing
    if (currentStatus === newStatus) return;
    
    // Update task status via API
    updateTaskStatus(taskId, newStatus);
}

/**
 * Update task status via API
 */
function updateTaskStatus(taskId, newStatus) {
    fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_name: newStatus })
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to update task');
        return response.json();
    })
    .then(() => {
        // Update local data
        const task = allTasks.find(t => t.id == taskId);
        if (task) {
            task.status_name = newStatus;
        }
        const filteredTask = filteredTasks.find(t => t.id == taskId);
        if (filteredTask) {
            filteredTask.status_name = newStatus;
        }
        
        // Re-render
        renderKanbanView();
    })
    .catch(error => {
        alert('Error updating task: ' + error.message);
        console.error('Update error:', error);
    });
}

// ========================================================================
//                        ADD TASK MODAL
// ========================================================================

/**
 * Open Add Task Modal
 */
function openAddTaskModal() {
    const modal = document.createElement('div');
    modal.id = 'add-task-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background-color: rgba(0,0,0,0.5); display: flex; align-items: center; 
        justify-content: center; z-index: 1000;
    `;
    
    // FIX #5: Show ALL columns, not just visible ones
    const allColumns = columnSettings;
    
    let formFields = '';
    allColumns.forEach(col => {
        // Skip auto-generated fields
        if (col.column_name === 'id') return;
        
        let fieldHtml = '';
        const label = col.display_name;
        const name = col.column_name;
        
        if (col.column_type === 'text') {
            fieldHtml = `<input type="text" id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'date') {
            fieldHtml = `<input type="date" id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'number') {
            fieldHtml = `<input type="number" id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'lookup_status') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
            (lookupData.lkp_status || []).forEach(s => {
                fieldHtml += `<option value="${s.name}">${s.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_priority') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_priority || []).forEach(p => {
                fieldHtml += `<option value="${p.name}">${p.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_stage') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_stage || []).forEach(s => {
                fieldHtml += `<option value="${s.name}">${s.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_environment') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_environment || []).forEach(e => {
                fieldHtml += `<option value="${e.name}">${e.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_projects') {
            // FIX #14: Only show active projects (status = 'Active'), fallback to all if none active
            let activeProjects = (lookupData.projects || []).filter(p => p.status && p.status.toLowerCase() === 'active');
            if (activeProjects.length === 0) {
                activeProjects = lookupData.projects || [];
            }
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            activeProjects.forEach(p => {
                fieldHtml += `<option value="${p.prj_id}">${p.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_categories') {
            fieldHtml = `<select id="task-${name}" onchange="filterSubcategories('task')" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.categories || []).forEach(c => {
                fieldHtml += `<option value="${c.cat_id}">${c.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_subcategories') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None (select category first)</option>`;
            // Initially show all subcategories
            (lookupData.subcategories || []).forEach(sc => {
                fieldHtml += `<option value="${sc.subcat_id}" data-category="${sc.category_id || sc.cat_id}">${sc.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else {
            fieldHtml = `<input type="text" id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        }
        
        formFields += `
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 500; color: #495057;">
                    ${label}${col.column_name === 'title' || col.column_name === 'status_name' ? ' *' : ''}
                </label>
                ${fieldHtml}
            </div>
        `;
    });
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 8px; padding: 30px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <h2 style="margin: 0 0 20px 0; color: #212529;">
                <i class="fa-solid fa-plus-circle"></i> Add New Task
            </h2>
            
            <form id="add-task-form" onsubmit="handleAddTaskSubmit(event); return false;">
                <div style="display: flex; gap: 10px; margin-bottom: 20px; position: sticky; top: 0; background: white; z-index: 10; padding-bottom: 10px; border-bottom: 2px solid #dee2e6;">
                    <button type="submit" class="save-button" style="flex: 1; margin: 0; padding: 10px;">
                        <i class="fa-solid fa-check"></i> Save Task
                    </button>
                    <button type="button" onclick="closeAddTaskModal()" style="flex: 1; margin: 0; padding: 10px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
                        <i class="fa-solid fa-times"></i> Cancel
                    </button>
                </div>
                
                ${formFields}
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Filter subcategories based on selected category
 */
function filterSubcategories(prefix) {
    const categorySelect = document.getElementById(`${prefix}-category_id`);
    const subcategorySelect = document.getElementById(`${prefix}-subcategory_id`);
    
    if (!categorySelect || !subcategorySelect) return;
    
    const selectedCategory = categorySelect.value;
    const allOptions = Array.from(subcategorySelect.options);
    
    // Show/hide options based on category
    allOptions.forEach(option => {
        if (option.value === '') {
            option.style.display = '';
            option.textContent = selectedCategory ? 'None' : 'None (select category first)';
        } else {
            const optionCategory = option.getAttribute('data-category');
            if (!selectedCategory || optionCategory === selectedCategory) {
                option.style.display = '';
            } else {
                option.style.display = 'none';
            }
        }
    });
    
    // Reset selection if current value is now hidden
    const currentOption = subcategorySelect.options[subcategorySelect.selectedIndex];
    if (currentOption && currentOption.style.display === 'none') {
        subcategorySelect.value = '';
    }
}

/**
 * Close Add Task Modal
 */
function closeAddTaskModal() {
    const modal = document.getElementById('add-task-modal');
    if (modal) {
        modal.remove();
    }
}

/**
 * Handle Add Task Form Submission
 */
function handleAddTaskSubmit(event) {
    event.preventDefault();
    
    const taskData = {};
    const allColumns = columnSettings; // Use all columns
    
    allColumns.forEach(col => {
        if (col.column_name === 'id') return;
        
        const field = document.getElementById(`task-${col.column_name}`);
        if (field) {
            const value = field.value.trim();
            // Always add the field to taskData, even if empty (for validation)
            taskData[col.column_name] = value || null;
        }
    });
    
    // Validate required fields
    if (!taskData.title || taskData.title === null) {
        alert('Task Name is required');
        return;
    }
    if (!taskData.status_name || taskData.status_name === null) {
        alert('Status is required');
        return;
    }
    
    // Submit to API
    fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to create task');
        return response.json();
    })
    .then(newTask => {
        alert('Task created successfully!');
        closeAddTaskModal();
        
        // Refresh tasks
        initializeTasksTable();
    })
    .catch(error => {
        alert('Error creating task: ' + error.message);
        console.error('Create task error:', error);
    });
}

/**
 * Edit existing task
 */
function editTask(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) {
        alert('Task not found');
        return;
    }
    
    const modal = document.createElement('div');
    modal.id = 'edit-task-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background-color: rgba(0,0,0,0.5); display: flex; align-items: center; 
        justify-content: center; z-index: 1000;
    `;
    
    // Get ALL columns (not just visible ones) - FIX #5
    const allColumns = columnSettings;
    
    let formFields = '';
    allColumns.forEach(col => {
        if (col.column_name === 'id') return;
        
        let fieldHtml = '';
        const label = col.display_name;
        const name = col.column_name;
        const currentValue = task[name] || '';
        
        if (col.column_type === 'text') {
            fieldHtml = `<input type="text" id="task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'date') {
            fieldHtml = `<input type="date" id="task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'number') {
            fieldHtml = `<input type="number" id="task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'lookup_status') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
            (lookupData.lkp_status || []).forEach(s => {
                const selected = s.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${s.name}" ${selected}>${s.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_priority') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_priority || []).forEach(p => {
                const selected = p.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${p.name}" ${selected}>${p.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_stage') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_stage || []).forEach(s => {
                const selected = s.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${s.name}" ${selected}>${s.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_environment') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_environment || []).forEach(e => {
                const selected = e.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${e.name}" ${selected}>${e.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_projects') {
            // FIX #14: Filter out inactive projects, fallback to all if none active
            let activeProjects = (lookupData.projects || []).filter(p => (p.status && p.status.toLowerCase() === 'active'));
            if (activeProjects.length === 0) {
                activeProjects = lookupData.projects || [];
            }
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            activeProjects.forEach(p => {
                const selected = p.prj_id === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${p.prj_id}" ${selected}>${p.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_categories') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.categories || []).forEach(c => {
                const selected = c.cat_id === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${c.cat_id}" ${selected}>${c.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_subcategories') {
            fieldHtml = `<select id="task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.subcategories || []).forEach(sc => {
                const selected = sc.subcat_id === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${sc.subcat_id}" data-category="${sc.category_id || sc.cat_id}" ${selected}>${sc.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else {
            fieldHtml = `<input type="text" id="task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        }
        
        formFields += `
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 500; color: #495057;">
                    ${label}${col.column_name === 'title' || col.column_name === 'status_name' ? ' *' : ''}
                </label>
                ${fieldHtml}
            </div>
        `;
    });
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 8px; padding: 30px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto;">
            <h2 style="margin: 0 0 20px 0; color: #212529;">Edit Task #${taskId}</h2>
            <form id="edit-task-form" onsubmit="handleEditTaskSubmit(event, ${taskId})">
                <div style="display: flex; gap: 10px; margin-bottom: 20px; position: sticky; top: 0; background: white; z-index: 10; padding-bottom: 10px; border-bottom: 2px solid #dee2e6;">
                    <button type="submit" class="save-button" style="flex: 1; margin: 0; padding: 10px;">
                        <i class="fa-solid fa-save"></i> Save Changes
                    </button>
                    <button type="button" onclick="closeEditTaskModal()" style="flex: 1; margin: 0; padding: 10px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
                        <i class="fa-solid fa-times"></i> Cancel
                    </button>
                </div>
                ${formFields}
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Close edit task modal
 */
function closeEditTaskModal() {
    const modal = document.getElementById('edit-task-modal');
    if (modal) modal.remove();
}

/**
 * Handle edit task form submission
 */
function handleEditTaskSubmit(event, taskId) {
    event.preventDefault();
    
    const taskData = {};
    const allColumns = columnSettings;
    
    allColumns.forEach(col => {
        if (col.column_name === 'id') return;
        
        const field = document.getElementById(`task-${col.column_name}`);
        if (field) {
            const value = field.value.trim();
            taskData[col.column_name] = value || null;
        }
    });
    
    // Validate required fields
    if (!taskData.title || taskData.title === null) {
        alert('Task Name is required');
        return;
    }
    if (!taskData.status_name || taskData.status_name === null) {
        alert('Status is required');
        return;
    }
    
    // Submit to API
    fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to update task');
        return response.json();
    })
    .then(() => {
        alert('Task updated successfully!');
        closeEditTaskModal();
        initializeTasksTable();
    })
    .catch(error => {
        alert('Error updating task: ' + error.message);
        console.error('Update task error:', error);
    });
}

/**
 * Duplicate task
 */
function duplicateTask(taskId) {
    const task = allTasks.find(t => t.id === taskId);
    if (!task) {
        alert('Task not found');
        return;
    }
    
    const modal = document.createElement('div');
    modal.id = 'duplicate-task-modal';
    modal.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
        background-color: rgba(0,0,0,0.5); display: flex; align-items: center; 
        justify-content: center; z-index: 1000;
    `;
    
    const allColumns = columnSettings;
    
    let formFields = '';
    allColumns.forEach(col => {
        if (col.column_name === 'id') return;
        
        let fieldHtml = '';
        const label = col.display_name;
        const name = col.column_name;
        const currentValue = task[name] || '';
        
        if (col.column_type === 'text') {
            fieldHtml = `<input type="text" id="dup-task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'date') {
            fieldHtml = `<input type="date" id="dup-task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'number') {
            fieldHtml = `<input type="number" id="dup-task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        } else if (col.column_type === 'lookup_status') {
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
            (lookupData.lkp_status || []).forEach(s => {
                const selected = s.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${s.name}" ${selected}>${s.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_priority') {
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_priority || []).forEach(p => {
                const selected = p.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${p.name}" ${selected}>${p.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_stage') {
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_stage || []).forEach(s => {
                const selected = s.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${s.name}" ${selected}>${s.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_environment') {
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.lkp_environment || []).forEach(e => {
                const selected = e.name === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${e.name}" ${selected}>${e.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_projects') {
            let activeProjects = (lookupData.projects || []).filter(p => (p.status && p.status.toLowerCase() === 'active'));
            if (activeProjects.length === 0) {
                activeProjects = lookupData.projects || [];
            }
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            activeProjects.forEach(p => {
                const selected = p.prj_id === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${p.prj_id}" ${selected}>${p.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_categories') {
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.categories || []).forEach(c => {
                const selected = c.cat_id === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${c.cat_id}" ${selected}>${c.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else if (col.column_type === 'lookup_subcategories') {
            fieldHtml = `<select id="dup-task-${name}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">
                <option value="">None</option>`;
            (lookupData.subcategories || []).forEach(sc => {
                const selected = sc.subcat_id === currentValue ? 'selected' : '';
                fieldHtml += `<option value="${sc.subcat_id}" data-category="${sc.category_id || sc.cat_id}" ${selected}>${sc.name}</option>`;
            });
            fieldHtml += `</select>`;
        } else {
            fieldHtml = `<input type="text" id="dup-task-${name}" value="${currentValue}" style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px;">`;
        }
        
        formFields += `
            <div style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 500; color: #495057;">
                    ${label}${col.column_name === 'title' || col.column_name === 'status_name' ? ' *' : ''}
                </label>
                ${fieldHtml}
            </div>
        `;
    });
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 8px; padding: 30px; max-width: 600px; width: 90%; max-height: 80vh; overflow-y: auto;">
            <h2 style="margin: 0 0 20px 0; color: #212529;">Duplicate Task (Copy of #${taskId})</h2>
            <form id="duplicate-task-form" onsubmit="handleDuplicateTaskSubmit(event)">
                <div style="display: flex; gap: 10px; margin-bottom: 20px; position: sticky; top: 0; background: white; z-index: 10; padding-bottom: 10px; border-bottom: 2px solid #dee2e6;">
                    <button type="submit" class="save-button" style="flex: 1; margin: 0; padding: 10px;">
                        <i class="fa-solid fa-save"></i> Create Copy
                    </button>
                    <button type="button" onclick="closeDuplicateTaskModal()" style="flex: 1; margin: 0; padding: 10px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
                        <i class="fa-solid fa-times"></i> Cancel
                    </button>
                </div>
                ${formFields}
            </form>
        </div>
    `;
    
    document.body.appendChild(modal);
}

/**
 * Close duplicate task modal
 */
function closeDuplicateTaskModal() {
    const modal = document.getElementById('duplicate-task-modal');
    if (modal) modal.remove();
}

/**
 * Handle duplicate task form submission
 */
function handleDuplicateTaskSubmit(event) {
    event.preventDefault();
    
    const taskData = {};
    const allColumns = columnSettings;
    
    allColumns.forEach(col => {
        if (col.column_name === 'id') return;
        
        const field = document.getElementById(`dup-task-${col.column_name}`);
        if (field) {
            const value = field.value.trim();
            // Always add the field to taskData, even if empty (for validation)
            taskData[col.column_name] = value || null;
        }
    });
    
    // Validate required fields
    if (!taskData.title || taskData.title === null) {
        alert('Task Name is required');
        return;
    }
    if (!taskData.status_name || taskData.status_name === null) {
        alert('Status is required');
        return;
    }
    
    // Submit to API
    fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to duplicate task');
        return response.json();
    })
    .then(() => {
        alert('Task duplicated successfully!');
        closeDuplicateTaskModal();
        initializeTasksTable();
    })
    .catch(error => {
        alert('Error duplicating task: ' + error.message);
        console.error('Duplicate task error:', error);
    });
}

/**
 * Delete task
 */
function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task? This action cannot be undone.')) {
        return;
    }
    
    fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to delete task');
        return response.json();
    })
    .then(() => {
        alert('Task deleted successfully!');
        initializeTasksTable();
    })
    .catch(error => {
        alert('Error deleting task: ' + error.message);
        console.error('Delete task error:', error);
    });
}

// ========================================================================
//                        PROJECTS KANBAN VIEW
// ========================================================================

let selectedProjectId = null;

/**
 * Initialize Projects Kanban page
 */
function initializeProjectsKanban() {
    const container = document.getElementById('projects-kanban-container');
    container.innerHTML = '<p>Loading projects...</p>';
    
    // Fetch tasks and lookups
    Promise.all([
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/lookups').then(r => r.json())
    ])
    .then(([tasks, lookups]) => {
        allTasks = tasks;
        lookupData = lookups;
        
        // Select first project by default
        const projects = lookupData.projects || [];
        if (projects.length > 0) {
            selectedProjectId = projects[0].prj_id;
        }
        
        renderProjectsKanban();
    })
    .catch(error => {
        container.innerHTML = `<p style="color:red;">Error loading projects: ${error.message}</p>`;
        console.error('Error loading projects:', error);
    });
}

/**
 * Render Projects Kanban with left navigation
 */
function renderProjectsKanban() {
    const container = document.getElementById('projects-kanban-container');
    const projects = lookupData.projects || [];
    
    let html = `
        <div style="display: flex; height: calc(100vh - 120px); gap: 0;">
            <!-- Left Navigation Panel -->
            <div style="width: 250px; background-color: #f8f9fa; border-right: 1px solid #dee2e6; overflow-y: auto; flex-shrink: 0;">
                <div style="padding: 15px; border-bottom: 1px solid #dee2e6; background-color: white;">
                    <h3 style="margin: 0 0 10px 0; font-size: 1.1em; color: #495057;">
                        <i class="fa-solid fa-diagram-project"></i> Projects
                    </h3>
                    <input type="text" id="project-search" placeholder="Search projects..." 
                           style="width: 100%; padding: 8px; border: 1px solid #ced4da; border-radius: 4px; font-size: 0.9em;">
                </div>
                
                <!-- Checkboxes -->
                <div style="padding: 10px; background-color: white; border-bottom: 1px solid #dee2e6;">
                    <label style="display: flex; align-items: center; font-size: 0.9em; margin-bottom: 8px; cursor: pointer;">
                        <input type="checkbox" id="hide-completed-projects" onchange="toggleHideCompletedProjects(this.checked)" ${hideCompletedProjects ? 'checked' : ''} style="margin-right: 8px; width: 16px; height: 16px; cursor: pointer;">
                        <span style="font-weight: 500;">Hide Completed Projects</span>
                    </label>
                    <label style="display: flex; align-items: center; font-size: 0.9em; cursor: pointer;">
                        <input type="checkbox" id="hide-completed-tasks" onchange="toggleHideCompletedTasks(this.checked)" ${hideCompletedTasks ? 'checked' : ''} style="margin-right: 8px; width: 16px; height: 16px; cursor: pointer;">
                        <span style="font-weight: 500;">Hide Completed Tasks</span>
                    </label>
                </div>
                
                <div id="project-results" style="padding: 10px;"></div>
                <div id="project-list" style="padding: 10px; display: none;">
    `;
    
    // Filter projects based on search and hide completed
    let filteredProjects = projects.filter(p => {
        const searchTerm = (document.getElementById('project-search')?.value || '').toLowerCase();
        const matchesSearch = !searchTerm || p.name.toLowerCase().includes(searchTerm);
        
        if (!matchesSearch) return false;
        
        const hideCompleted = document.getElementById('hide-completed-projects')?.checked;
        if (hideCompleted) {
            const tasksInProject = allTasks.filter(t => t.project_id === p.prj_id && t.is_archived === 0);
            const hasPendingTasks = tasksInProject.some(t => t.status_name !== 'Done');
            return hasPendingTasks;
        }
        
        return true;
    });
    
    // Render project list
    filteredProjects.forEach(project => {
        const tasksInProject = allTasks.filter(t => t.project_id === project.prj_id && t.is_archived === 0);
        const isSelected = selectedProjectId === project.prj_id;
        
        html += `
            <div onclick="selectProject('${project.prj_id}')" 
                 style="padding: 12px; margin-bottom: 8px; border-radius: 6px; cursor: pointer; 
                        background-color: ${isSelected ? '#007bff' : 'white'}; 
                        color: ${isSelected ? 'white' : '#212529'};
                        border: 1px solid ${isSelected ? '#007bff' : '#dee2e6'};
                        transition: all 0.2s;">
                <div style="font-weight: 600; margin-bottom: 4px;">${project.name}</div>
                <div style="font-size: 0.85em; opacity: 0.8;">
                    ${tasksInProject.length} tasks
                </div>
            </div>
        `;
    });
    
    html += `
                </div>
            </div>
            
            <!-- Right Kanban Board -->
            <div id="project-kanban-board" style="flex-grow: 1; display: flex; flex-direction: column;">
                <!-- General Search Bar -->
                <div style="padding: 15px; background-color: white; border-bottom: 1px solid #dee2e6;">
                    <input type="text" id="general-search" placeholder="Search tasks and projects..." 
                           style="width: 100%; padding: 10px; border: 1px solid #ced4da; border-radius: 4px;"
                           oninput="handleGeneralSearch(this.value)">
                </div>
                
                <div style="flex-grow: 1; padding: 20px; overflow-x: auto;">
    `;
    
    if (selectedProjectId) {
        html += renderProjectKanbanBoard(selectedProjectId);
    } else {
        html += '<p style="text-align: center; color: #6c757d; margin-top: 50px;">Select a project to view its tasks</p>';
    }
    
    html += `
                </div>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    
    // Attach event listener to project search input
    const projectSearchInput = document.getElementById('project-search');
    if (projectSearchInput) {
        projectSearchInput.addEventListener('input', (e) => {
            updateProjectResults(e.target.value);
        });
    }
    
    // Initial render of project list
    updateProjectResults('');
}

/**
 * Update project results without re-rendering entire page
 */
function updateProjectResults(searchTerm) {
    const resultsContainer = document.getElementById('project-results');
    
    if (!resultsContainer) return;
    
    const term = searchTerm.toLowerCase();
    const hideCompleted = document.getElementById('hide-completed-projects')?.checked;
    
    let filteredProjects = lookupData.projects.filter(project => {
        const tasksInProject = allTasks.filter(t => t.project_id === project.prj_id && t.is_archived === 0);
        const pendingTasks = tasksInProject.filter(t => t.status_name !== 'Done');
        
        // Hide if checkbox is checked AND project has no pending tasks
        if (hideCompleted && pendingTasks.length === 0) return false;
        
        if (searchTerm && !project.name.toLowerCase().includes(term)) return false;
        return true;
    });
    
    let html = '';
    filteredProjects.forEach(project => {
        const tasksInProject = allTasks.filter(t => t.project_id === project.prj_id && t.is_archived === 0);
        const openTasks = tasksInProject.filter(t => t.status_name !== 'Done').length;
        const totalTasks = tasksInProject.length;
        const isSelected = selectedProjectId === project.prj_id;
        
        html += `
            <div onclick="selectProject('${project.prj_id}')" 
                 style="padding: 12px; margin-bottom: 8px; border-radius: 6px; cursor: pointer; 
                        background-color: ${isSelected ? '#e3f2fd' : 'white'};
                        border: 2px solid ${isSelected ? '#2196F3' : '#dee2e6'};
                        transition: all 0.2s; display: flex; justify-content: space-between; align-items: center;">
                <div style="font-weight: ${isSelected ? '600' : '500'}; font-size: 0.95em;">
                    ${project.name}
                </div>
                <div style="font-size: 0.8em; color: #6c757d; white-space: nowrap; margin-left: 10px;">
                    ${openTasks}/${totalTasks}${project.status && project.status.toLowerCase() === 'inactive' ? ' • Inactive' : ''}
                </div>
            </div>
        `;
    });
    
    if (filteredProjects.length === 0) {
        html = '<p style="color: #6c757d; padding: 20px; text-align: center;">No projects found</p>';
    }
    
    resultsContainer.innerHTML = html;
}

/**
 * Render Kanban board for selected project
 */
function renderProjectKanbanBoard(projectId) {
    const project = lookupData.projects.find(p => p.prj_id === projectId);
    let projectTasks = allTasks.filter(t => t.project_id === projectId && t.is_archived === 0);
    
    // Apply hide completed tasks filter
    if (hideCompletedTasks) {
        projectTasks = projectTasks.filter(t => t.status_name && t.status_name.toLowerCase() !== 'done');
    }
    
    // Apply general search filter
    if (generalSearchTerm) {
        projectTasks = projectTasks.filter(t => {
            return Object.values(t).some(val => 
                val && String(val).toLowerCase().includes(generalSearchTerm)
            );
        });
    }
    
    const statuses = lookupData.lkp_status || [];
    
    let html = `
        <div style="margin-bottom: 20px;">
            <h2 style="margin: 0 0 10px 0; color: #212529;">${project ? project.name : 'Project'}</h2>
            <p style="color: #6c757d; margin: 0;">${projectTasks.length} active tasks</p>
        </div>
        
        <div style="display: flex; gap: 15px; overflow-x: auto; padding-bottom: 20px;">
    `;
    
    // Create a column for each status
    statuses.forEach(status => {
        const statusName = status.name;
        const tasksInStatus = projectTasks.filter(t => t.status_name === statusName);
        
        // Status colors
        const statusColors = {
            'TBD': '#6c757d',
            'In Progress': '#007bff',
            'Done': '#28a745',
            'Waiting': '#ffc107',
            'Cancelled': '#dc3545'
        };
        const headerColor = statusColors[statusName] || '#6c757d';
        
        html += `
            <div class="kanban-column" data-status="${statusName}" 
                 style="min-width: 280px; background-color: #f8f9fa; border-radius: 8px; padding: 10px; flex-shrink: 0;"
                 ondrop="handleProjectKanbanDrop(event)" 
                 ondragover="handleKanbanDragOver(event)">
                
                <div style="background-color: ${headerColor}; color: white; padding: 10px; border-radius: 6px; margin-bottom: 10px; font-weight: 600;">
                    ${statusName} (${tasksInStatus.length})
                </div>
                
                <div class="kanban-cards" style="min-height: 100px;">
        `;
        
        // Render cards for this status
        tasksInStatus.forEach(task => {
            html += renderKanbanCard(task);
        });
        
        html += `
                </div>
            </div>
        `;
    });
    
    html += `</div>`;
    
    return html;
}

/**
 * Select a project
 */
function selectProject(projectId) {
    selectedProjectId = projectId;
    renderProjectsKanban();
}

/**
 * Handle drop on Project Kanban column
 */
function handleProjectKanbanDrop(event) {
    event.preventDefault();
    
    const taskId = event.dataTransfer.getData('taskId');
    const currentStatus = event.dataTransfer.getData('currentStatus');
    
    // Find the column element
    let column = event.target;
    while (column && !column.classList.contains('kanban-column')) {
        column = column.parentElement;
    }
    
    if (!column) return;
    
    const newStatus = column.dataset.status;
    
    // Reset opacity
    document.querySelectorAll('.kanban-card').forEach(card => {
        card.style.opacity = '1';
    });
    
    // If status hasn't changed, do nothing
    if (currentStatus === newStatus) return;
    
    // Update task status via API
    updateProjectTaskStatus(taskId, newStatus);
}

/**
 * Update task status for project kanban
 */
function updateProjectTaskStatus(taskId, newStatus) {
    fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status_name: newStatus })
    })
    .then(response => {
        if (!response.ok) throw new Error('Failed to update task');
        return response.json();
    })
    .then(() => {
        // Update local data
        const task = allTasks.find(t => t.id == taskId);
        if (task) {
            task.status_name = newStatus;
        }
        
        // Re-render
        renderProjectsKanban();
    })
    .catch(error => {
        alert('Error updating task: ' + error.message);
        console.error('Update error:', error);
    });
}

/**
 * Handle project search
 */
function handleProjectSearch(searchTerm) {
    updateProjectResults(searchTerm);
}

/**
 * Handle general search (tasks and projects)
 */
function handleGeneralSearch(searchTerm) {
    generalSearchTerm = searchTerm.toLowerCase();
    renderProjectsKanban();
}

/**
 * Toggle hide completed projects
 */
function toggleHideCompletedProjects(checked) {
    hideCompletedProjects = checked;
    const searchTerm = document.getElementById('project-search')?.value || '';
    updateProjectResults(searchTerm);
}

/**
 * Toggle hide completed tasks
 */
function toggleHideCompletedTasks(checked) {
    hideCompletedTasks = checked;
    // Re-render the entire projects page to refresh the Kanban board
    renderProjectsKanban();
}

// ========================================================================
//                        HOME PAGE
// ========================================================================

/**
 * Initialize Home Page
 */
function initializeHomePage() {
    const container = document.getElementById('home-container');
    container.innerHTML = '<p>Loading dashboard...</p>';
    
    Promise.all([
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/lookups').then(r => r.json())
    ])
    .then(([tasks, lookups]) => {
        allTasks = tasks;
        lookupData = lookups;
        renderHomePage();
    })
    .catch(error => {
        container.innerHTML = `<p style="color:red;">Error loading dashboard: ${error.message}</p>`;
        console.error('Error:', error);
    });
}

/**
 * Render Home Page
 */
function renderHomePage() {
    const container = document.getElementById('home-container');
    
    // Get recent tasks (last 5 modified)
    const recentTasks = [...allTasks]
        .filter(t => t.is_archived === 0)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5);
    
    // Get projects with recent task activity
    const projectsMap = new Map();
    allTasks.filter(t => t.is_archived === 0 && t.project_id).forEach(task => {
        const existing = projectsMap.get(task.project_id);
        if (!existing || new Date(task.created_at) > new Date(existing.lastModified)) {
            const project = lookupData.projects?.find(p => p.prj_id === task.project_id);
            if (project) {
                projectsMap.set(task.project_id, {
                    ...project,
                    lastModified: task.created_at,
                    taskCount: allTasks.filter(t => t.project_id === task.project_id && t.is_archived === 0).length
                });
            }
        }
    });
    
    const recentProjects = Array.from(projectsMap.values())
        .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))
        .slice(0, 5);
    
    // Get overdue tasks
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const overdueTasks = allTasks.filter(t => {
        if (!t.due_date || t.is_archived === 1 || t.status_name === 'Done') return false;
        const dueDate = new Date(t.due_date);
        return dueDate < today;
    }).sort((a, b) => new Date(a.due_date) - new Date(b.due_date));
    
    let html = `
        <div style="display: grid; grid-template-columns: 1fr 1fr 300px; gap: 20px; height: calc(100vh - 120px);">
            <!-- Recent Tasks Panel -->
            <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow-y: auto;">
                <h3 style="margin: 0 0 15px 0; color: #212529;">
                    <i class="fa-solid fa-clock-rotate-left"></i> Recently Modified Tasks
                </h3>
                ${recentTasks.length === 0 ? '<p style="color: #6c757d;">No tasks yet</p>' : ''}
                ${recentTasks.map(task => `
                    <div style="padding: 12px; margin-bottom: 10px; border-left: 4px solid #007bff; background-color: #f8f9fa; border-radius: 4px;">
                        <div style="font-weight: 600; margin-bottom: 5px;">${task.title}</div>
                        <div style="font-size: 0.85em; color: #6c757d;">
                            <span style="background-color: ${task.status_name === 'Done' ? '#28a745' : '#007bff'}; color: white; padding: 2px 8px; border-radius: 3px; margin-right: 8px;">
                                ${task.status_name}
                            </span>
                            ${task.due_date ? `<i class="fa-solid fa-calendar"></i> ${new Date(task.due_date).toLocaleDateString()}` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <!-- Recent Projects Panel -->
            <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow-y: auto;">
                <h3 style="margin: 0 0 15px 0; color: #212529;">
                    <i class="fa-solid fa-diagram-project"></i> Active Projects
                </h3>
                ${recentProjects.length === 0 ? '<p style="color: #6c757d;">No projects yet</p>' : ''}
                ${recentProjects.map(project => `
                    <div style="padding: 12px; margin-bottom: 10px; border-left: 4px solid #28a745; background-color: #f8f9fa; border-radius: 4px; cursor: pointer;"
                         onclick="navigateToProject('${project.prj_id}')">
                        <div style="font-weight: 600; margin-bottom: 5px;">${project.name}</div>
                        <div style="font-size: 0.85em; color: #6c757d;">
                            ${project.taskCount} tasks • Last activity: ${new Date(project.lastModified).toLocaleDateString()}
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <!-- Overdue Tasks Notification Panel -->
            <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow-y: auto;">
                <h3 style="margin: 0 0 15px 0; color: #dc3545;">
                    <i class="fa-solid fa-bell"></i> Overdue Tasks
                </h3>
                ${overdueTasks.length === 0 ? 
                    '<p style="color: #28a745;"><i class="fa-solid fa-check-circle"></i> No overdue tasks!</p>' : 
                    overdueTasks.map(task => `
                        <div style="padding: 10px; margin-bottom: 10px; border: 1px solid #dc3545; background-color: #fff5f5; border-radius: 4px;">
                            <div style="font-weight: 600; font-size: 0.9em; margin-bottom: 3px; color: #dc3545;">${task.title}</div>
                            <div style="font-size: 0.75em; color: #6c757d;">
                                Due: ${new Date(task.due_date).toLocaleDateString()}
                            </div>
                        </div>
                    `).join('')
                }
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Navigate to project from home page
 */
function navigateToProject(projectId) {
    selectedProjectId = projectId;
    renderPage('nav-projects');
}

// ========================================================================
//                        FAQ PAGES WITH WIKI-STYLE EDITOR
// ========================================================================

/**
 * Initialize FAQ page with wiki-style editor
 */
function initializeFAQPage(pageName, pageTitle) {
    const container = document.getElementById(`faq-${pageName}-container`);
    
    // Load from database instead of localStorage
    fetch(`/api/faq/${pageName}`)
        .then(response => response.json())
        .then(data => {
            const content = data.content || `<p>Click Edit to add content for ${pageTitle}...</p>`;
            renderFAQContent(pageName, pageTitle, content);
        })
        .catch(error => {
            console.error('Error loading FAQ page:', error);
            renderFAQContent(pageName, pageTitle, `<p>Click Edit to add content for ${pageTitle}...</p>`);
        });
}

/**
 * Render FAQ page content with edit/view modes
 */
function renderFAQContent(pageName, pageTitle, content) {
    const container = document.getElementById(`faq-${pageName}-container`);
    const storageKey = `faq_${pageName}_content`;
    
    container.innerHTML = `
        <div style="padding: 20px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0;">${pageTitle}</h2>
                <button onclick="editFAQPage('${pageName}', '${pageTitle}')" class="save-button" style="margin: 0;">
                    <i class="fa-solid fa-edit"></i> Edit
                </button>
            </div>
            <div id="faq-${pageName}-view" style="padding: 20px; background: white; border-radius: 8px; min-height: 200px;">
                ${content}
            </div>
        </div>
    `;
    
    // Fix links to open in new tab
    const viewContainer = document.getElementById(`faq-${pageName}-view`);
    fixLinksInContent(viewContainer);
}

/**
 * Edit FAQ page
 */
function editFAQPage(pageName, pageTitle) {
    const container = document.getElementById(`faq-${pageName}-container`);
    const storageKey = `faq_${pageName}_content`;
    const currentContent = localStorage.getItem(storageKey) || '';
    
    container.innerHTML = `
        <div style="padding: 20px;">
            <h2 style="margin-bottom: 20px;">${pageTitle} - Editing</h2>
            
            <!-- Toolbar (full wiki toolbar) -->
            <div id="faq-toolbar" style="position: sticky; top: 0; z-index: 100; padding: 10px; background-color: #f8f9fa; border: 1px solid #dee2e6; margin-bottom: 10px; display: flex; gap: 5px; flex-wrap: wrap; align-items: center;">
                <button onclick="saveFAQPage('${pageName}', '${pageTitle}')" style="margin: 0; padding: 8px 15px; background-color: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 500;">
                    <i class="fa-solid fa-save"></i> Save
                </button>
                <button onclick="cancelFAQEdit('${pageName}', '${pageTitle}')" style="margin: 0; padding: 8px 15px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    <i class="fa-solid fa-times"></i> Cancel
                </button>
                <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                <button onclick="document.execCommand('undo')" title="Undo (Ctrl+Z)" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    <i class="fa-solid fa-undo"></i>
                </button>
                <button onclick="document.execCommand('redo')" title="Redo (Ctrl+Y)" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;">
                    <i class="fa-solid fa-redo"></i>
                </button>
                <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                <button onclick="formatFAQText('bold')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Bold"><i class="fa-solid fa-bold"></i></button>
                <button onclick="formatFAQText('italic')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Italic"><i class="fa-solid fa-italic"></i></button>
                <button onclick="formatFAQText('underline')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Underline"><i class="fa-solid fa-underline"></i></button>
                <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                <button onclick="formatFAQText('formatBlock', 'h1')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Heading 1">H1</button>
                <button onclick="formatFAQText('formatBlock', 'h2')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Heading 2">H2</button>
                <button onclick="formatFAQText('formatBlock', 'h3')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Heading 3">H3</button>
                <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                <button onclick="formatFAQText('insertUnorderedList')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Bullet List"><i class="fa-solid fa-list-ul"></i></button>
                <button onclick="formatFAQText('insertOrderedList')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Numbered List"><i class="fa-solid fa-list-ol"></i></button>
                <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                <button onclick="insertFAQLink('${pageName}')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Insert Link"><i class="fa-solid fa-link"></i></button>
                <label style="margin: 0; padding: 8px 15px; background-color: #007bff; color: white; border-radius: 4px; cursor: pointer;" title="Insert Image">
                    <i class="fa-solid fa-image"></i>
                    <input type="file" id="faq-${pageName}-image-upload" accept="image/*" style="display: none;" onchange="handleFAQImageUpload(event, '${pageName}')">
                </label>
                <button onclick="insertFAQTable('${pageName}')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Insert Table"><i class="fa-solid fa-table"></i></button>
            </div>
            
            <!-- Editor -->
            <div id="faq-${pageName}-editor" contenteditable="true" style="min-height: 400px; padding: 20px; border: 1px solid #ced4da; border-radius: 4px; background: white; outline: none;">
                ${currentContent}
            </div>
        </div>
    `;
    
    // Focus editor
    document.getElementById(`faq-${pageName}-editor`).focus();
}

/**
 * Format text in FAQ editor
 */
function formatFAQText(command, value = null) {
    document.execCommand(command, false, value);
}

/**
 * Insert link in FAQ editor
 */
function insertFAQLink(pageName) {
    const url = prompt('Enter URL:');
    if (url) {
        document.execCommand('createLink', false, url);
    }
}

/**
 * Handle image upload for FAQ editor
 */
function handleFAQImageUpload(event, pageName) {
    const file = event.target.files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('image', file);
    
    fetch('/api/wiki/upload-image', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.url) {
            const editor = document.getElementById(`faq-${pageName}-editor`);
            editor.focus();
            
            const img = document.createElement('img');
            img.src = data.url;
            img.style.maxWidth = '100%';
            img.style.height = 'auto';
            
            const selection = window.getSelection();
            if (selection.rangeCount > 0) {
                const range = selection.getRangeAt(0);
                range.insertNode(img);
                range.collapse(false);
            }
        }
    })
    .catch(error => {
        console.error('Upload error:', error);
        alert('Failed to upload image');
    });
}

/**
 * Insert table in FAQ editor
 */
function insertFAQTable(pageName) {
    const rows = prompt('Number of rows:', '3');
    const cols = prompt('Number of columns:', '3');
    
    if (!rows || !cols) return;
    
    const numRows = parseInt(rows);
    const numCols = parseInt(cols);
    
    if (isNaN(numRows) || isNaN(numCols) || numRows < 1 || numCols < 1) {
        alert('Please enter valid numbers');
        return;
    }
    
    let tableHTML = '<table border="1" style="border-collapse: collapse; width: 100%; margin: 10px 0;">';
    
    // Header row
    tableHTML += '<tr>';
    for (let c = 0; c < numCols; c++) {
        tableHTML += '<th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2;">Header ' + (c + 1) + '</th>';
    }
    tableHTML += '</tr>';
    
    // Data rows
    for (let r = 1; r < numRows; r++) {
        tableHTML += '<tr>';
        for (let c = 0; c < numCols; c++) {
            tableHTML += '<td style="border: 1px solid #ddd; padding: 8px;">Cell</td>';
        }
        tableHTML += '</tr>';
    }
    
    tableHTML += '</table><p><br></p>';
    
    const editor = document.getElementById(`faq-${pageName}-editor`);
    editor.focus();
    
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const fragment = range.createContextualFragment(tableHTML);
        range.insertNode(fragment);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
    }
}

/**
 * Save FAQ page
 */
function saveFAQPage(pageName, pageTitle) {
    const editor = document.getElementById(`faq-${pageName}-editor`);
    let content = editor.innerHTML;
    
    // Auto-linkify plain text URLs (www.example.com, http://example.com, etc.)
    const urlPattern = /(^|[^"'])((?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?)/gi;
    content = content.replace(urlPattern, function(match, prefix, url) {
        // Don't linkify if already inside an href attribute
        if (prefix === 'href="' || prefix === "href='") {
            return match;
        }
        // Add https:// if no protocol
        const fullUrl = url.match(/^https?:\/\//i) ? url : 'https://' + url;
        return prefix + '<a href="' + fullUrl + '" target="_blank" rel="noopener noreferrer">' + url + '</a>';
    });
    
    // Save to database instead of localStorage
    fetch(`/api/faq/${pageName}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content: content })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            renderFAQContent(pageName, pageTitle, content);
        }
    })
    .catch(error => {
        console.error('Error saving FAQ page:', error);
        alert('Failed to save FAQ page');
    });
}

/**
 * Cancel FAQ edit
 */
function cancelFAQEdit(pageName, pageTitle) {
    // Reload from database
    initializeFAQPage(pageName, pageTitle);
}

// ========================================================================
//                        SEARCH PAGE
// ========================================================================

/**
 * Initialize Search Page
 */
function initializeSearchPage() {
    const container = document.getElementById('search-container');
    container.innerHTML = '<p>Loading search...</p>';
    
    Promise.all([
        fetch('/api/tasks').then(r => r.json()),
        fetch('/api/lookups').then(r => r.json()),
        fetch('/api/wiki/structure').then(r => r.json()).catch(() => [])
    ])
    .then(([tasks, lookups, wikiData]) => {
        allTasks = tasks;
        lookupData = lookups;
        wikiGroups = wikiData || []; // API returns array directly
        renderSearchPage('');
    })
    .catch(error => {
        container.innerHTML = `<p style="color:red;">Error loading search: ${error.message}</p>`;
        console.error('Error:', error);
    });
}

/**
 * Render Search Page
 */
function renderSearchPage(searchTerm) {
    const container = document.getElementById('search-container');
    
    let html = `
        <div style="margin-bottom: 30px;">
            <input type="text" id="global-search-input" placeholder="Search tasks, projects, wiki pages..." 
                   value="${searchTerm}"
                   style="width: 100%; padding: 15px; border: 2px solid #007bff; border-radius: 8px; font-size: 1.1em;">
        </div>
        <div id="search-results"></div>
    `;
    
    container.innerHTML = html;
    
    // Attach event listener AFTER rendering
    const searchInput = document.getElementById('global-search-input');
    searchInput.addEventListener('input', (e) => {
        performSearch(e.target.value);
    });
    
    // Perform initial search if term provided
    if (searchTerm) {
        performSearch(searchTerm);
    }
}

/**
 * Perform search and update results
 */
function performSearch(searchTerm) {
    const resultsContainer = document.getElementById('search-results');
    
    if (!searchTerm) {
        resultsContainer.innerHTML = '<p style="text-align: center; color: #6c757d; margin-top: 50px;">Enter a search term to find tasks, projects, wiki pages, and FAQ</p>';
        return;
    }
    
    const term = searchTerm.toLowerCase();
    
    // Search tasks
    const matchingTasks = allTasks.filter(t => 
        t.is_archived === 0 && (
            (t.title && t.title.toLowerCase().includes(term)) ||
            (t.status_name && t.status_name.toLowerCase().includes(term)) ||
            Object.values(t).some(v => v && String(v).toLowerCase().includes(term))
        )
    );
    
    // Search projects
    const matchingProjects = (lookupData.projects || []).filter(p =>
        p.name.toLowerCase().includes(term)
    );
    
    // Search Wiki pages
    const matchingWikiPages = [];
    if (wikiGroups && wikiGroups.length > 0) {
        wikiGroups.forEach(group => {
            group.pages.forEach(page => {
                if (page.title.toLowerCase().includes(term) || 
                    (page.content && page.content.toLowerCase().includes(term))) {
                    matchingWikiPages.push({
                        title: page.title,
                        group: group.name,
                        content: page.content ? page.content.substring(0, 100) + '...' : ''
                    });
                }
            });
        });
    }
    
    // Search FAQ pages
    const faqPages = [
        { id: 'nav-faq-quicklinks', name: 'Quick Links' },
        { id: 'nav-faq-quickinfo', name: 'Quick Info' },
        { id: 'nav-faq-logs', name: 'Logs' }
    ];
    const matchingFAQ = faqPages.filter(p => 
        p.name.toLowerCase().includes(term)
    );
    
    let html = `<div style="display: flex; flex-direction: column; gap: 30px;">`;
    
    // Tasks Results
    html += `
        <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="margin: 0 0 15px 0; color: #212529;">
                <i class="fa-solid fa-list-check"></i> Tasks (${matchingTasks.length})
            </h3>
            ${matchingTasks.length === 0 ? '<p style="color: #6c757d;">No matching tasks</p>' : ''}
            ${matchingTasks.slice(0, 10).map(task => `
                <div style="padding: 8px 12px; margin-bottom: 6px; border-left: 4px solid #007bff; background-color: #f8f9fa; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;">
                    <div style="font-weight: 600;">${task.title}</div>
                    <div style="font-size: 0.85em; color: #6c757d; white-space: nowrap; margin-left: 15px;">
                        ${task.status_name}${task.priority_name ? ` • ${task.priority_name}` : ''}
                    </div>
                </div>
            `).join('')}
            ${matchingTasks.length > 10 ? `<p style="color: #6c757d; font-size: 0.9em;">...and ${matchingTasks.length - 10} more</p>` : ''}
        </div>
    `;
    
    // Projects Results
    html += `
        <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h3 style="margin: 0 0 15px 0; color: #212529;">
                    <i class="fa-solid fa-diagram-project"></i> Projects (${matchingProjects.length})
                </h3>
                ${matchingProjects.length === 0 ? '<p style="color: #6c757d;">No matching projects</p>' : ''}
                ${matchingProjects.map(project => {
                    const projectTasks = allTasks.filter(t => t.project_id === project.prj_id && t.is_archived === 0);
                    return `
                        <div style="padding: 12px; margin-bottom: 10px; border-left: 4px solid #28a745; background-color: #f8f9fa; border-radius: 4px; cursor: pointer;"
                             onclick="navigateToProject('${project.prj_id}')">
                            <div style="font-weight: 600; margin-bottom: 5px;">${project.name}</div>
                            <div style="font-size: 0.85em; color: #6c757d;">
                                ${projectTasks.length} tasks
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        
        // Wiki Results
        html += `
            <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h3 style="margin: 0 0 15px 0; color: #212529;">
                    <i class="fa-solid fa-book"></i> Wiki Pages (${matchingWikiPages.length})
                </h3>
                ${matchingWikiPages.length === 0 ? '<p style="color: #6c757d;">No matching wiki pages</p>' : ''}
                ${matchingWikiPages.slice(0, 10).map(page => `
                    <div style="padding: 12px; margin-bottom: 10px; border-left: 4px solid #17a2b8; background-color: #f8f9fa; border-radius: 4px;">
                        <div style="font-weight: 600; margin-bottom: 5px;">${page.title}</div>
                        <div style="font-size: 0.85em; color: #6c757d;">
                            Group: ${page.group}${page.content ? ' • ' + page.content : ''}
                        </div>
                    </div>
                `).join('')}
                ${matchingWikiPages.length > 10 ? `<p style="color: #6c757d; font-size: 0.9em;">...and ${matchingWikiPages.length - 10} more</p>` : ''}
            </div>
        `;
        
        // FAQ Results
        html += `
            <div style="background: white; border-radius: 8px; padding: 20px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <h3 style="margin: 0 0 15px 0; color: #212529;">
                    <i class="fa-solid fa-circle-question"></i> FAQ Pages (${matchingFAQ.length})
                </h3>
                ${matchingFAQ.length === 0 ? '<p style="color: #6c757d;">No matching FAQ pages</p>' : ''}
                ${matchingFAQ.map(page => `
                    <div style="padding: 12px; margin-bottom: 10px; border-left: 4px solid #ffc107; background-color: #f8f9fa; border-radius: 4px; cursor: pointer;"
                         onclick="navigateToPage('${page.id}')">
                        <div style="font-weight: 600;">${page.name}</div>
                    </div>
                `).join('')}
            </div>
        `;
        
        html += `</div>`;
    
    resultsContainer.innerHTML = html;
}

/**
 * Handle global search input (deprecated - kept for compatibility)
 */
function handleGlobalSearch(searchTerm) {
    performSearch(searchTerm);
}

// ========================================================================
//                        WIKI PAGE
// ========================================================================

let wikiGroups = [];
let selectedPageId = null;
let currentPageContent = '';
let expandedGroups = new Set(); // Track which groups are expanded
let autoSaveTimer = null;
let autoSaveEnabled = true;
let isFullscreen = false;

/**
 * Initialize Wiki Page
 */
function initializeWikiPage() {
    const container = document.getElementById('wiki-container');
    container.innerHTML = '<p>Loading wiki...</p>';
    
    fetch('/api/wiki/structure')
    .then(r => r.json())
    .then(groups => {
        wikiGroups = groups;
        renderWikiPage();
    })
    .catch(error => {
        container.innerHTML = `<p style="color:red;">Error loading wiki: ${error.message}</p>`;
        console.error('Error:', error);
    });
}

/**
 * Render Wiki Page with navigation and content area
 */
function renderWikiPage() {
    const container = document.getElementById('wiki-container');
    
    let html = `
        <div style="display: flex; height: calc(100vh - 120px); gap: 0;">
            <!-- Left Navigation Panel -->
            <div style="width: 280px; background-color: #f8f9fa; border-right: 1px solid #dee2e6; overflow-y: auto; flex-shrink: 0;">
                <div style="padding: 15px; border-bottom: 1px solid #dee2e6; background-color: white;">
                    <h3 style="margin: 0 0 10px 0; font-size: 1.1em; color: #495057;">
                        <i class="fa-solid fa-book"></i> Wiki Pages
                    </h3>
                    <button class="save-button" style="width: 100%; margin: 0; padding: 8px;" onclick="createNewGroup()">
                        <i class="fa-solid fa-folder-plus"></i> New Group
                    </button>
                </div>
                
                <div id="wiki-nav-tree" style="padding: 10px;">
                    ${renderWikiNavTree()}
                </div>
            </div>
            
            <!-- Right Content Area -->
            <div id="wiki-content-area" style="flex-grow: 1; display: flex; flex-direction: column; background: white;">
                ${renderWikiContent()}
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Render Wiki Navigation Tree
 */
function renderWikiNavTree() {
    if (wikiGroups.length === 0) {
        return '<p style="color: #6c757d; padding: 10px;">No groups yet. Create one to get started!</p>';
    }
    
    let html = '';
    
    wikiGroups.forEach((group, groupIndex) => {
        html += `
            <div class="wiki-group" style="margin-bottom: 10px;">
                <div style="display: flex; align-items: center; padding: 8px; background-color: #e9ecef; border-radius: 4px; cursor: pointer;"
                     onclick="toggleGroup('${group.group_id}')">
                    <i class="fa-solid fa-chevron-right" id="chevron-${group.group_id}" style="margin-right: 8px; transition: transform 0.2s; transform: rotate(${expandedGroups.has(group.group_id) ? '90deg' : '0deg'});"></i>
                    <i class="fa-solid fa-folder" style="margin-right: 8px; color: #ffc107;"></i>
                    <span style="flex-grow: 1; font-weight: 600;">${group.name}</span>
                    
                    <div onclick="event.stopPropagation();" style="display: flex; gap: 5px;">
                        ${groupIndex > 0 ? `<i class="fa-solid fa-arrow-up" style="cursor: pointer; color: #6c757d;" onclick="moveGroupUp(${groupIndex})" title="Move up"></i>` : ''}
                        ${groupIndex < wikiGroups.length - 1 ? `<i class="fa-solid fa-arrow-down" style="cursor: pointer; color: #6c757d;" onclick="moveGroupDown(${groupIndex})" title="Move down"></i>` : ''}
                        <i class="fa-solid fa-pen" style="cursor: pointer; color: #007bff;" onclick="renameGroup('${group.group_id}')" title="Rename"></i>
                        <i class="fa-solid fa-trash" style="cursor: pointer; color: #dc3545;" onclick="deleteGroup('${group.group_id}')" title="Delete"></i>
                    </div>
                </div>
                
                <div id="pages-${group.group_id}" style="display: ${expandedGroups.has(group.group_id) ? 'block' : 'none'}; margin-left: 20px; margin-top: 5px;">
                    ${group.pages.map((page, pageIndex) => `
                        <div style="display: flex; align-items: center; padding: 6px 8px; margin-bottom: 3px; border-radius: 3px; cursor: pointer; background-color: ${selectedPageId === page.page_id ? '#007bff' : 'white'}; color: ${selectedPageId === page.page_id ? 'white' : '#212529'};"
                             onclick="selectPage('${page.page_id}')">
                            <i class="fa-solid fa-file-lines" style="margin-right: 8px; font-size: 0.85em;"></i>
                            <span style="flex-grow: 1; font-size: 0.9em;">${page.title}</span>
                            
                            <div onclick="event.stopPropagation();" style="display: flex; gap: 5px;">
                                ${pageIndex > 0 ? `<i class="fa-solid fa-arrow-up" style="cursor: pointer; font-size: 0.8em;" onclick="movePageUp('${group.group_id}', ${pageIndex})" title="Move up"></i>` : ''}
                                ${pageIndex < group.pages.length - 1 ? `<i class="fa-solid fa-arrow-down" style="cursor: pointer; font-size: 0.8em;" onclick="movePageDown('${group.group_id}', ${pageIndex})" title="Move down"></i>` : ''}
                                <i class="fa-solid fa-trash" style="cursor: pointer; font-size: 0.8em; color: ${selectedPageId === page.page_id ? 'white' : '#dc3545'};" onclick="deletePage('${page.page_id}')" title="Delete"></i>
                            </div>
                        </div>
                    `).join('')}
                    
                    <button onclick="createNewPage('${group.group_id}')" 
                            style="width: 100%; margin-top: 5px; padding: 6px; background-color: #28a745; color: white; border: none; border-radius: 3px; cursor: pointer; font-size: 0.85em;">
                        <i class="fa-solid fa-plus"></i> New Page
                    </button>
                </div>
            </div>
        `;
    });
    
    return html;
}

/**
 * Render Wiki Content Area
 */
function renderWikiContent() {
    if (!selectedPageId) {
        return `
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #6c757d;">
                <div style="text-align: center;">
                    <i class="fa-solid fa-book-open fa-4x" style="margin-bottom: 20px;"></i>
                    <p>Select a page to view or edit</p>
                </div>
            </div>
        `;
    }
    
    // Find selected page
    let page = null;
    for (let group of wikiGroups) {
        page = group.pages.find(p => p.page_id === selectedPageId);
        if (page) break;
    }
    
    if (!page) return '<p>Page not found</p>';
    
    // Convert markdown to HTML for display
    console.log('=== RENDERING PAGE ===');
    console.log('Page content (Markdown):', page.content);
    const htmlContent = markdownToHTML(page.content || '*No content yet. Click Edit to add content.*');
    console.log('Converted HTML:', htmlContent);
    
    return `
        <div style="border-bottom: 1px solid #dee2e6; padding: 15px; background-color: #f8f9fa;">
            <h2 style="margin: 0; color: #212529;">${page.title}</h2>
            <p style="margin: 5px 0 0 0; font-size: 0.85em; color: #6c757d;">
                Last updated: ${new Date(page.updated_at).toLocaleString()}
            </p>
        </div>
        
        <div style="flex-grow: 1; overflow-y: auto; padding: 20px;">
            <div id="wiki-editor-mode">
                <div style="margin-bottom: 15px; display: flex; gap: 10px;">
                    <button class="save-button" style="margin: 0; padding: 8px 15px;" onclick="toggleWikiEditMode()">
                        <i class="fa-solid fa-pen"></i> Edit
                    </button>
                </div>
                
                <div id="wiki-preview" style="line-height: 1.8; max-width: 900px;">
                    ${htmlContent}
                </div>
            </div>
            
            <div id="wiki-edit-mode" style="display: none;">
                <div id="wiki-toolbar" style="margin-bottom: 15px; display: flex; gap: 10px; flex-wrap: wrap; padding: 10px; background-color: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px; position: sticky; top: 0; z-index: 100;">
                    <button class="save-button" style="margin: 0; padding: 8px 15px;" onclick="saveWikiPage()">
                        <i class="fa-solid fa-save"></i> Save
                    </button>
                    <button style="margin: 0; padding: 8px 15px; background-color: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer;" onclick="cancelWikiEdit()">
                        <i class="fa-solid fa-times"></i> Cancel
                    </button>
                    <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                    <button onclick="document.execCommand('undo')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Undo (Ctrl+Z)">
                        <i class="fa-solid fa-undo"></i>
                    </button>
                    <button onclick="document.execCommand('redo')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Redo (Ctrl+Y)">
                        <i class="fa-solid fa-redo"></i>
                    </button>
                    <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                    <button onclick="formatText('bold')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Bold (Ctrl+B)"><b>B</b></button>
                    <button onclick="formatText('italic')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Italic (Ctrl+I)"><i>I</i></button>
                    <button onclick="formatText('underline')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Underline (Ctrl+U)"><u>U</u></button>
                    <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                    <button onclick="formatText('formatBlock', 'h1')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Heading 1">H1</button>
                    <button onclick="formatText('formatBlock', 'h2')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Heading 2">H2</button>
                    <button onclick="formatText('formatBlock', 'h3')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Heading 3">H3</button>
                    <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                    <button onclick="formatText('insertUnorderedList')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Bullet List"><i class="fa-solid fa-list-ul"></i></button>
                    <button onclick="formatText('insertOrderedList')" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Numbered List"><i class="fa-solid fa-list-ol"></i></button>
                    <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                    <button onclick="insertWikiLink()" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Insert Link"><i class="fa-solid fa-link"></i></button>
                    <label style="margin: 0; padding: 8px 15px; background-color: #007bff; color: white; border-radius: 4px; cursor: pointer;" title="Insert Image">
                        <i class="fa-solid fa-image"></i>
                        <input type="file" id="wiki-image-upload" accept="image/*" style="display: none;" onchange="handleWikiImageUpload(event)">
                    </label>
                    <button onclick="insertWikiTable()" style="margin: 0; padding: 8px 12px; background-color: #495057; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Insert Table"><i class="fa-solid fa-table"></i></button>
                    <div style="width: 1px; background-color: #dee2e6; margin: 0 5px;"></div>
                    <button onclick="toggleWikiFullscreen()" id="fullscreen-btn" style="margin: 0; padding: 8px 12px; background-color: #17a2b8; color: white; border: none; border-radius: 4px; cursor: pointer;" title="Fullscreen (F11)">
                        <i class="fa-solid fa-expand"></i>
                    </button>
                    <div style="margin-left: auto; display: flex; align-items: center; gap: 10px;">
                        <span id="autosave-status" style="font-size: 0.85em; color: #6c757d;"></span>
                        <label style="display: flex; align-items: center; gap: 5px; cursor: pointer;">
                            <input type="checkbox" id="autosave-toggle" checked onchange="toggleAutoSave()">
                            <span style="font-size: 0.85em;">Auto-save</span>
                        </label>
                    </div>
                </div>
                
                <!-- ContentEditable Rich Text Editor -->
                <div id="wiki-editor-container" style="position: relative;">
                    <div id="wiki-rich-editor" 
                         contenteditable="true"
                         style="min-height: 400px; padding: 20px; border: 1px solid #ced4da; border-radius: 4px; background: white; line-height: 1.6; outline: none;"
                         onkeyup="updateWikiPreview(); resetAutoSaveTimer();"
                         onkeydown="handleEditorKeydown(event)">
                    </div>
                </div>
                
                <h4 style="margin-top: 20px;">Preview (Markdown):</h4>
                <textarea id="wiki-markdown-preview" 
                          readonly
                          style="width: 100%; min-height: 200px; padding: 15px; border: 1px solid #dee2e6; border-radius: 4px; background-color: #f8f9fa; font-family: monospace; font-size: 0.9em;"></textarea>
            </div>
        </div>
    `;
}

/**
 * Toggle group expansion
 */
function toggleGroup(groupId) {
    const pagesDiv = document.getElementById(`pages-${groupId}`);
    const chevron = document.getElementById(`chevron-${groupId}`);
    
    if (pagesDiv.style.display === 'none') {
        pagesDiv.style.display = 'block';
        chevron.style.transform = 'rotate(90deg)';
        expandedGroups.add(groupId);
    } else {
        pagesDiv.style.display = 'none';
        chevron.style.transform = 'rotate(0deg)';
        expandedGroups.delete(groupId);
    }
}

/**
 * Select a wiki page
 */
function selectPage(pageId) {
    selectedPageId = pageId;
    renderWikiPage();
}

/**
 * Toggle wiki edit mode
 */
function toggleWikiEditMode() {
    document.getElementById('wiki-editor-mode').style.display = 'none';
    document.getElementById('wiki-edit-mode').style.display = 'block';
    
    // Find current page content
    let page = null;
    for (let group of wikiGroups) {
        page = group.pages.find(p => p.page_id === selectedPageId);
        if (page) break;
    }
    
    // Convert markdown to HTML for editing
    const htmlContent = markdownToHTML(page.content || '');
    document.getElementById('wiki-rich-editor').innerHTML = htmlContent;
    updateWikiPreview();
}

/**
 * Format text in contentEditable
 */
function formatText(command, value = null) {
    document.execCommand(command, false, value);
    document.getElementById('wiki-rich-editor').focus();
    updateWikiPreview();
}

/**
 * Insert link
 */
function insertWikiLink() {
    const url = prompt('Enter URL:');
    if (url) {
        const text = window.getSelection().toString() || 'Link';
        document.execCommand('createLink', false, url);
        updateWikiPreview();
    }
}

/**
 * Insert table into wiki editor
 */
function insertWikiTable() {
    const rows = prompt('Number of rows:', '3');
    const cols = prompt('Number of columns:', '3');
    
    if (!rows || !cols) return;
    
    const numRows = parseInt(rows);
    const numCols = parseInt(cols);
    
    if (isNaN(numRows) || isNaN(numCols) || numRows < 1 || numCols < 1) {
        alert('Please enter valid numbers');
        return;
    }
    
    // Create table HTML
    let tableHTML = '<table border="1" style="border-collapse: collapse; width: 100%; margin: 10px 0;">';
    
    // Header row
    tableHTML += '<tr>';
    for (let c = 0; c < numCols; c++) {
        tableHTML += '<th style="border: 1px solid #ddd; padding: 8px; background-color: #f2f2f2;">Header ' + (c + 1) + '</th>';
    }
    tableHTML += '</tr>';
    
    // Data rows
    for (let r = 1; r < numRows; r++) {
        tableHTML += '<tr>';
        for (let c = 0; c < numCols; c++) {
            tableHTML += '<td style="border: 1px solid #ddd; padding: 8px;">Cell</td>';
        }
        tableHTML += '</tr>';
    }
    
    tableHTML += '</table><p><br></p>'; // Add paragraph after table
    
    const editor = document.getElementById('wiki-rich-editor');
    editor.focus();
    
    // Insert at cursor position
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const fragment = range.createContextualFragment(tableHTML);
        range.insertNode(fragment);
        
        // Move cursor after table
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
    }
    
    updateWikiPreview();
    resetAutoSaveTimer();
}

/**
 * Update markdown preview from HTML editor
 */
function updateWikiPreview() {
    const htmlContent = document.getElementById('wiki-rich-editor').innerHTML;
    const markdown = htmlToMarkdown(htmlContent);
    document.getElementById('wiki-markdown-preview').value = markdown;
    console.log('Preview updated - Markdown:', markdown);
}

/**
 * Handle keyboard shortcuts in editor
 */
function handleEditorKeydown(event) {
    // Ctrl+B for Bold
    if (event.ctrlKey && event.key === 'b') {
        event.preventDefault();
        formatText('bold');
    }
    // Ctrl+I for Italic
    else if (event.ctrlKey && event.key === 'i') {
        event.preventDefault();
        formatText('italic');
    }
    // Ctrl+U for Underline
    else if (event.ctrlKey && event.key === 'u') {
        event.preventDefault();
        formatText('underline');
    }
    // Ctrl+S for Save
    else if (event.ctrlKey && event.key === 's') {
        event.preventDefault();
        saveWikiPage();
    }
}

/**
 * Reset auto-save timer
 */
function resetAutoSaveTimer() {
    if (!autoSaveEnabled) return;
    
    // Clear existing timer
    if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
    }
    
    // Set new timer for 30 seconds
    autoSaveTimer = setTimeout(() => {
        autoSaveWikiPage();
    }, 30000); // 30 seconds
    
    // Update status
    updateAutoSaveStatus('Unsaved changes');
}

/**
 * Auto-save wiki page
 */
function autoSaveWikiPage() {
    if (!selectedPageId || !autoSaveEnabled) return;
    
    const htmlContent = document.getElementById('wiki-rich-editor').innerHTML;
    const markdownContent = htmlToMarkdown(htmlContent);
    
    updateAutoSaveStatus('Saving...');
    
    fetch(`/api/wiki/pages/${selectedPageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: markdownContent })
    })
    .then(r => r.json())
    .then(() => {
        console.log('Auto-saved successfully');
        updateAutoSaveStatus('Auto-saved');
        
        // Update local data
        for (let group of wikiGroups) {
            const page = group.pages.find(p => p.page_id === selectedPageId);
            if (page) {
                page.content = markdownContent;
                page.updated_at = new Date().toISOString();
                break;
            }
        }
        
        // Clear status after 3 seconds
        setTimeout(() => {
            updateAutoSaveStatus('');
        }, 3000);
    })
    .catch(error => {
        console.error('Auto-save error:', error);
        updateAutoSaveStatus('Auto-save failed');
    });
}

/**
 * Update auto-save status message
 */
function updateAutoSaveStatus(message) {
    const statusEl = document.getElementById('autosave-status');
    if (statusEl) {
        statusEl.textContent = message;
        if (message === 'Auto-saved') {
            statusEl.style.color = '#28a745';
        } else if (message === 'Auto-save failed') {
            statusEl.style.color = '#dc3545';
        } else {
            statusEl.style.color = '#6c757d';
        }
    }
}

/**
 * Toggle auto-save on/off
 */
function toggleAutoSave() {
    autoSaveEnabled = document.getElementById('autosave-toggle').checked;
    if (autoSaveEnabled) {
        updateAutoSaveStatus('Auto-save enabled');
        setTimeout(() => updateAutoSaveStatus(''), 2000);
    } else {
        if (autoSaveTimer) {
            clearTimeout(autoSaveTimer);
        }
        updateAutoSaveStatus('Auto-save disabled');
    }
}

/**
 * Toggle fullscreen mode
 */
function toggleWikiFullscreen() {
    const container = document.getElementById('wiki-editor-container');
    const editor = document.getElementById('wiki-rich-editor');
    const toolbar = document.getElementById('wiki-toolbar');
    const btn = document.getElementById('fullscreen-btn');
    
    isFullscreen = !isFullscreen;
    
    if (isFullscreen) {
        // Enter fullscreen
        container.style.position = 'fixed';
        container.style.top = '60px'; // Below toolbar
        container.style.left = '0';
        container.style.right = '0';
        container.style.bottom = '0';
        container.style.zIndex = '1000';
        container.style.backgroundColor = 'white';
        container.style.padding = '20px';
        
        editor.style.minHeight = 'calc(100vh - 180px)';
        editor.style.height = 'calc(100vh - 180px)';
        
        toolbar.style.position = 'fixed';
        toolbar.style.top = '0';
        toolbar.style.left = '0';
        toolbar.style.right = '0';
        
        btn.innerHTML = '<i class="fa-solid fa-compress"></i>';
        btn.title = 'Exit Fullscreen (F11)';
        
        // Hide preview in fullscreen
        document.querySelector('#wiki-edit-mode h4').style.display = 'none';
        document.getElementById('wiki-markdown-preview').style.display = 'none';
    } else {
        // Exit fullscreen
        container.style.position = 'relative';
        container.style.top = 'auto';
        container.style.left = 'auto';
        container.style.right = 'auto';
        container.style.bottom = 'auto';
        container.style.zIndex = 'auto';
        container.style.backgroundColor = 'transparent';
        container.style.padding = '0';
        
        editor.style.minHeight = '400px';
        editor.style.height = 'auto';
        
        toolbar.style.position = 'sticky';
        
        btn.innerHTML = '<i class="fa-solid fa-expand"></i>';
        btn.title = 'Fullscreen (F11)';
        
        // Show preview again
        document.querySelector('#wiki-edit-mode h4').style.display = 'block';
        document.getElementById('wiki-markdown-preview').style.display = 'block';
    }
}

/**
 * Cancel wiki edit
 */
function cancelWikiEdit() {
    // Clear auto-save timer
    if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = null;
    }
    
    // Exit fullscreen if active
    if (isFullscreen) {
        toggleWikiFullscreen();
    }
    
    document.getElementById('wiki-editor-mode').style.display = 'block';
    document.getElementById('wiki-edit-mode').style.display = 'none';
}

/**
 * Handle wiki image upload
 */
function handleWikiImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    console.log('Uploading image:', file.name);
    
    const formData = new FormData();
    formData.append('image', file);
    
    fetch('/api/upload/image', {
        method: 'POST',
        body: formData
    })
    .then(r => r.json())
    .then(data => {
        console.log('Image uploaded successfully:', data.url);
        
        // Get the editor and ensure it has focus
        const editor = document.getElementById('wiki-rich-editor');
        editor.focus();
        
        // Create wrapper div for resizable image
        const wrapper = document.createElement('div');
        wrapper.style.position = 'relative';
        wrapper.style.display = 'inline-block';
        wrapper.style.margin = '10px 0';
        wrapper.className = 'resizable-image-wrapper';
        
        // Create image element
        const img = document.createElement('img');
        img.src = data.url;
        img.alt = 'Uploaded image';
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.display = 'block';
        img.className = 'wiki-resizable-image';
        
        // Add click handler to show resize handles
        img.onclick = function(e) {
            e.stopPropagation();
            makeImageResizable(wrapper, img);
        };
        
        wrapper.appendChild(img);
        
        // Add a line break after wrapper for better editing
        const br = document.createElement('br');
        
        // Insert at cursor position
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            range.deleteContents();
            range.insertNode(br);
            range.insertNode(wrapper);
            // Move cursor after the break
            range.setStartAfter(br);
            range.collapse(true);
            selection.removeAllRanges();
            selection.addRange(range);
        } else {
            // Append to end if no selection
            editor.appendChild(wrapper);
            editor.appendChild(br);
        }
        
        console.log('Image inserted into editor');
        console.log('Editor HTML after insert:', editor.innerHTML);
        
        // Update preview
        updateWikiPreview();
        
        // Clear file input
        event.target.value = '';
        
        alert('Image inserted!');
    })
    .catch(error => {
        console.error('Image upload error:', error);
        alert('Error uploading image: ' + error.message);
    });
}

/**
 * Make image resizable with handles
 */
function makeImageResizable(wrapper, img) {
    // Remove existing handles if any
    const existingHandles = wrapper.querySelectorAll('.resize-handle');
    existingHandles.forEach(h => h.remove());
    
    // Add resize handles
    const positions = ['nw', 'ne', 'sw', 'se'];
    positions.forEach(pos => {
        const handle = document.createElement('div');
        handle.className = 'resize-handle resize-' + pos;
        handle.style.position = 'absolute';
        handle.style.width = '10px';
        handle.style.height = '10px';
        handle.style.backgroundColor = '#007bff';
        handle.style.border = '2px solid white';
        handle.style.borderRadius = '50%';
        handle.style.cursor = pos + '-resize';
        handle.style.zIndex = '10';
        
        // Position handles
        if (pos.includes('n')) handle.style.top = '-5px';
        if (pos.includes('s')) handle.style.bottom = '-5px';
        if (pos.includes('w')) handle.style.left = '-5px';
        if (pos.includes('e')) handle.style.right = '-5px';
        
        // Add resize functionality
        handle.onmousedown = function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const startX = e.clientX;
            const startY = e.clientY;
            const startWidth = img.offsetWidth;
            const startHeight = img.offsetHeight;
            const aspectRatio = startWidth / startHeight;
            
            function onMouseMove(e) {
                let newWidth = startWidth;
                let newHeight = startHeight;
                
                if (pos.includes('e')) {
                    newWidth = startWidth + (e.clientX - startX);
                } else if (pos.includes('w')) {
                    newWidth = startWidth - (e.clientX - startX);
                }
                
                // Maintain aspect ratio
                newHeight = newWidth / aspectRatio;
                
                // Set minimum size
                if (newWidth > 50 && newHeight > 50) {
                    img.style.width = newWidth + 'px';
                    img.style.height = newHeight + 'px';
                    img.style.maxWidth = 'none';
                }
            }
            
            function onMouseUp() {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                updateWikiPreview();
                resetAutoSaveTimer();
            }
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        };
        
        wrapper.appendChild(handle);
    });
    
    // Add border to show selection
    wrapper.style.border = '2px solid #007bff';
    wrapper.style.padding = '2px';
    
    // Click outside to deselect
    function deselectImage(e) {
        if (!wrapper.contains(e.target)) {
            wrapper.style.border = 'none';
            wrapper.style.padding = '0';
            const handles = wrapper.querySelectorAll('.resize-handle');
            handles.forEach(h => h.remove());
            document.removeEventListener('click', deselectImage);
        }
    }
    
    setTimeout(() => {
        document.addEventListener('click', deselectImage);
    }, 100);
}

/**
 * Save wiki page
 */
function saveWikiPage() {
    // Clear auto-save timer
    if (autoSaveTimer) {
        clearTimeout(autoSaveTimer);
        autoSaveTimer = null;
    }
    
    // Get HTML content from contentEditable
    const htmlContent = document.getElementById('wiki-rich-editor').innerHTML;
    console.log('=== SAVING WIKI PAGE ===');
    console.log('HTML Content:', htmlContent);
    
    // Convert HTML to Markdown
    const markdownContent = htmlToMarkdown(htmlContent);
    console.log('Markdown Content:', markdownContent);
    
    fetch(`/api/wiki/pages/${selectedPageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: markdownContent })
    })
    .then(r => r.json())
    .then(() => {
        console.log('Page saved successfully to database');
        alert('Page saved!');
        // Update local data
        for (let group of wikiGroups) {
            const page = group.pages.find(p => p.page_id === selectedPageId);
            if (page) {
                page.content = markdownContent;
                page.updated_at = new Date().toISOString();
                console.log('Updated local page content:', page.content);
                break;
            }
        }
        cancelWikiEdit();
        renderWikiPage();
    })
    .catch(error => {
        console.error('Save error:', error);
        alert('Error saving page: ' + error.message);
    });
}

/**
 * Create new group
 */
function createNewGroup() {
    const name = prompt('Enter group name:');
    if (!name) return;
    
    fetch('/api/wiki/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
    })
    .then(r => r.json())
    .then(() => {
        initializeWikiPage();
    })
    .catch(error => {
        alert('Error creating group: ' + error.message);
    });
}

/**
 * Rename group
 */
function renameGroup(groupId) {
    const group = wikiGroups.find(g => g.group_id === groupId);
    const newName = prompt('Enter new name:', group.name);
    if (!newName || newName === group.name) return;
    
    fetch(`/api/wiki/groups/${groupId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName })
    })
    .then(() => {
        initializeWikiPage();
    })
    .catch(error => {
        alert('Error renaming group: ' + error.message);
    });
}

/**
 * Delete group
 */
function deleteGroup(groupId) {
    const group = wikiGroups.find(g => g.group_id === groupId);
    if (!confirm(`Delete group "${group.name}" and all its pages?`)) return;
    
    fetch(`/api/wiki/groups/${groupId}`, {
        method: 'DELETE'
    })
    .then(() => {
        if (group.pages.some(p => p.page_id === selectedPageId)) {
            selectedPageId = null;
        }
        initializeWikiPage();
    })
    .catch(error => {
        alert('Error deleting group: ' + error.message);
    });
}

/**
 * Move group up
 */
function moveGroupUp(index) {
    if (index === 0) return;
    
    const group1 = wikiGroups[index];
    const group2 = wikiGroups[index - 1];
    
    Promise.all([
        fetch(`/api/wiki/groups/${group1.group_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: group2.sort_order })
        }),
        fetch(`/api/wiki/groups/${group2.group_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: group1.sort_order })
        })
    ])
    .then(() => {
        initializeWikiPage();
    });
}

/**
 * Move group down
 */
function moveGroupDown(index) {
    if (index === wikiGroups.length - 1) return;
    
    const group1 = wikiGroups[index];
    const group2 = wikiGroups[index + 1];
    
    Promise.all([
        fetch(`/api/wiki/groups/${group1.group_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: group2.sort_order })
        }),
        fetch(`/api/wiki/groups/${group2.group_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: group1.sort_order })
        })
    ])
    .then(() => {
        initializeWikiPage();
    });
}

/**
 * Create new page
 */
function createNewPage(groupId) {
    const title = prompt('Enter page title:');
    if (!title) return;
    
    fetch('/api/wiki/pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: groupId, title, content: '' })
    })
    .then(r => r.json())
    .then(data => {
        selectedPageId = data.page_id;
        initializeWikiPage();
    })
    .catch(error => {
        alert('Error creating page: ' + error.message);
    });
}

/**
 * Delete page
 */
function deletePage(pageId) {
    if (!confirm('Delete this page?')) return;
    
    fetch(`/api/wiki/pages/${pageId}`, {
        method: 'DELETE'
    })
    .then(() => {
        if (selectedPageId === pageId) {
            selectedPageId = null;
        }
        initializeWikiPage();
    })
    .catch(error => {
        alert('Error deleting page: ' + error.message);
    });
}

/**
 * Move page up
 */
function movePageUp(groupId, pageIndex) {
    const group = wikiGroups.find(g => g.group_id === groupId);
    if (pageIndex === 0) return;
    
    const page1 = group.pages[pageIndex];
    const page2 = group.pages[pageIndex - 1];
    
    Promise.all([
        fetch(`/api/wiki/pages/${page1.page_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: page2.sort_order })
        }),
        fetch(`/api/wiki/pages/${page2.page_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: page1.sort_order })
        })
    ])
    .then(() => {
        initializeWikiPage();
    });
}

/**
 * Move page down
 */
function movePageDown(groupId, pageIndex) {
    const group = wikiGroups.find(g => g.group_id === groupId);
    if (pageIndex === group.pages.length - 1) return;
    
    const page1 = group.pages[pageIndex];
    const page2 = group.pages[pageIndex + 1];
    
    Promise.all([
        fetch(`/api/wiki/pages/${page1.page_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: page2.sort_order })
        }),
        fetch(`/api/wiki/pages/${page2.page_id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sort_order: page1.sort_order })
        })
    ])
    .then(() => {
        initializeWikiPage();
    });
}

// ========================================================================
//                        EXPORT TO EXCEL
// ========================================================================

/**
 * Export tasks to Excel file
 */
function exportTasksToExcel() {
    // Get visible columns
    const visibleColumns = columnSettings.filter(c => c.is_visible === 1);
    
    // Create CSV content
    let csv = '';
    
    // Add headers
    const headers = visibleColumns.map(col => col.display_name);
    csv += headers.join(',') + '\n';
    
    // Add data rows
    allTasks.forEach(task => {
        const row = visibleColumns.map(col => {
            let value = task[col.column_name] || '';
            
            // Handle special formatting
            if (typeof value === 'string' && value.includes(',')) {
                value = `"${value}"`;  // Wrap in quotes if contains comma
            }
            
            return value;
        });
        csv += row.join(',') + '\n';
    });
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const timestamp = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `synaapz_tasks_${timestamp}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ========================================================================
//                        FIX LINKS IN CONTENT
// ========================================================================

/**
 * Fix all links in content to open in new tab and handle URLs properly
 */
function fixLinksInContent(container) {
    if (!container) return;
    
    const links = container.querySelectorAll('a');
    links.forEach(link => {
        // Set target to open in new tab
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
        
        // Fix URL if it doesn't have protocol
        let href = link.getAttribute('href');
        if (href && !href.match(/^https?:\/\//i) && !href.match(/^mailto:/i)) {
            // Add https:// if missing
            link.setAttribute('href', 'https://' + href.replace(/^\/\//, ''));
        }
    });
}

// Add event delegation for dynamically loaded content
document.addEventListener('click', function(e) {
    // Only handle actual anchor tags, not buttons or other elements
    if (e.target.tagName === 'A' || e.target.closest('a')) {
        const link = e.target.tagName === 'A' ? e.target : e.target.closest('a');
        let href = link.getAttribute('href');
        
        // Skip if no href or if it's a hash/javascript link
        if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
        
        // Skip if link already has target="_blank" (already processed)
        if (link.getAttribute('target') === '_blank') return;
        
        // Fix relative URLs (but not blob: or data: URLs)
        if (href && !href.match(/^https?:\/\//i) && !href.match(/^mailto:/i) && !href.match(/^blob:/i) && !href.match(/^data:/i)) {
            e.preventDefault();
            window.open('https://' + href.replace(/^\/\//, ''), '_blank', 'noopener,noreferrer');
        }
    }
}, true);


// ========================================================================
//                        TRASH PAGE
// ========================================================================

// Add trash page route
pageRoutes['nav-trash'] = {
    title: 'Trash',
    content: '<div id="trash-container"></div>'
};

/**
 * Initialize Trash Page
 */
function initializeTrashPage() {
    console.log('Loading trash page...');
    fetch('/api/tasks?include_deleted=true')
        .then(response => {
            console.log('Trash API response status:', response.status);
            return response.json();
        })
        .then(tasks => {
            console.log('Trash tasks received:', tasks.length, tasks);
            renderTrashPage(tasks);
        })
        .catch(error => {
            console.error('Error loading trash:', error);
        });
}

/**
 * Render Trash Page
 */
function renderTrashPage(tasks) {
    const container = document.getElementById('trash-container');
    
    let html = `
        <div style="padding: 20px;">
            <h2>Trash</h2>
            <p style="color: #6c757d;">Deleted tasks can be restored or permanently deleted.</p>
            <div style="margin-top: 20px;">
    `;
    
    if (tasks.length === 0) {
        html += `<p style="color: #6c757d;">Trash is empty.</p>`;
    } else {
        tasks.forEach(task => {
            html += `
                <div style="background: white; border-radius: 8px; padding: 15px; margin-bottom: 10px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <div style="font-weight: 600; margin-bottom: 5px;">${task.title}</div>
                            <div style="font-size: 0.85em; color: #6c757d;">
                                ${task.status_name || 'N/A'} • ${task.priority_name || 'N/A'}
                            </div>
                        </div>
                        <div style="display: flex; gap: 10px;">
                            <button onclick="restoreTask(${task.id})" style="padding: 8px 15px; background-color: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer;">
                                <i class="fa-solid fa-undo"></i> Restore
                            </button>
                            <button onclick="permanentlyDeleteTask(${task.id})" style="padding: 8px 15px; background-color: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer;">
                                <i class="fa-solid fa-trash"></i> Delete Forever
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
    }
    
    html += `
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Restore task from trash
 */
function restoreTask(taskId) {
    if (!confirm('Restore this task?')) return;
    
    fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ is_deleted: 0 })
    })
    .then(response => response.json())
    .then(() => {
        initializeTrashPage();
    })
    .catch(error => {
        console.error('Error restoring task:', error);
        alert('Failed to restore task');
    });
}

/**
 * Permanently delete task
 */
function permanentlyDeleteTask(taskId) {
    if (!confirm('PERMANENTLY delete this task? This cannot be undone!')) return;
    
    fetch(`/api/tasks/${taskId}?hard=true`, {
        method: 'DELETE'
    })
    .then(response => response.json())
    .then(() => {
        initializeTrashPage();
    })
    .catch(error => {
        console.error('Error deleting task:', error);
        alert('Failed to delete task');
    });
}


// ========================================================================

// ========================================================================
//                    DATA MANAGEMENT PAGE - V2
// ========================================================================

let dataManagementState = {
    currentHierarchy: 'category',
    selectedTask: null,
    currentTab: 'properties', // properties, category, dates
    tasks: [],
    navWidth: 300,
    isResizing: false
};

/**
 * Initialize Data Management Page
 */
function initializeDataManagementPage() {
    console.log('Initializing Data Management Page...');
    
    fetch('/api/tasks')
        .then(response => response.json())
        .then(tasks => {
            dataManagementState.tasks = tasks;
            renderDataManagementPage();
            initializeResizer();
        })
        .catch(error => {
            console.error('Error loading tasks:', error);
            document.getElementById('data-management-container').innerHTML = `
                <div style="padding: 20px; text-align: center;">
                    <p style="color: red;">Error loading data management page</p>
                </div>
            `;
        });
}

/**
 * Render the Data Management Page with resizable 3-panel layout
 */
function renderDataManagementPage() {
    const container = document.getElementById('data-management-container');
    
    container.innerHTML = `
        <div style="display: flex; flex-direction: column; height: 100%; background: #f8f9fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
            <!-- Top Bar with Hierarchy Tabs -->
            <div style="background: white; border-bottom: 2px solid #e9ecef; padding: 10px 20px; display: flex; gap: 10px;">
                <button onclick="changeHierarchy('category')" 
                        class="hierarchy-tab"
                        style="padding: 8px 16px; border: none; background: ${dataManagementState.currentHierarchy === 'category' ? '#4a90e2' : '#e9ecef'}; 
                               color: ${dataManagementState.currentHierarchy === 'category' ? 'white' : '#495057'}; border-radius: 4px; cursor: pointer; font-weight: 500;">
                    Category
                </button>
                <button onclick="changeHierarchy('subcategory')" 
                        class="hierarchy-tab"
                        style="padding: 8px 16px; border: none; background: ${dataManagementState.currentHierarchy === 'subcategory' ? '#4a90e2' : '#e9ecef'}; 
                               color: ${dataManagementState.currentHierarchy === 'subcategory' ? 'white' : '#495057'}; border-radius: 4px; cursor: pointer; font-weight: 500;">
                    Sub-Category
                </button>
                <button onclick="changeHierarchy('project')" 
                        class="hierarchy-tab"
                        style="padding: 8px 16px; border: none; background: ${dataManagementState.currentHierarchy === 'project' ? '#4a90e2' : '#e9ecef'}; 
                               color: ${dataManagementState.currentHierarchy === 'project' ? 'white' : '#495057'}; border-radius: 4px; cursor: pointer; font-weight: 500;">
                    Task Projects
                </button>
                <button onclick="changeHierarchy('group')" 
                        class="hierarchy-tab"
                        style="padding: 8px 16px; border: none; background: ${dataManagementState.currentHierarchy === 'group' ? '#4a90e2' : '#e9ecef'}; 
                               color: ${dataManagementState.currentHierarchy === 'group' ? 'white' : '#495057'}; border-radius: 4px; cursor: pointer; font-weight: 500;">
                    Task Groups
                </button>
                <button onclick="changeHierarchy('tasks')" 
                        class="hierarchy-tab"
                        style="padding: 8px 16px; border: none; background: ${dataManagementState.currentHierarchy === 'tasks' ? '#4a90e2' : '#e9ecef'}; 
                               color: ${dataManagementState.currentHierarchy === 'tasks' ? 'white' : '#495057'}; border-radius: 4px; cursor: pointer; font-weight: 500;">
                    Tasks
                </button>
            </div>
            
            <!-- Main 3-Panel Layout -->
            <div style="display: flex; flex: 1; overflow: hidden;">
                <!-- Left: Navigation Tree (Resizable) -->
                <div id="data-nav-tree" style="width: ${dataManagementState.navWidth}px; background: white; border-right: 1px solid #dee2e6; overflow-y: auto; padding: 20px; position: relative;">
                    ${renderNavigationTree()}
                </div>
                
                <!-- Resizer Handle -->
                <div id="data-resizer" style="width: 5px; background: #dee2e6; cursor: col-resize; position: relative; z-index: 10;">
                    <div style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 3px; height: 40px; background: #adb5bd; border-radius: 2px;"></div>
                </div>
                
                <!-- Center: Detail View (Editable) -->
                <div id="data-detail-view" style="flex: 1; background: white; overflow-y: auto; padding: 20px;">
                    ${renderDetailView()}
                </div>
                
                <!-- Right: Properties Panel with Tabs -->
                <div id="data-properties-panel" style="width: 300px; background: white; border-left: 1px solid #dee2e6; overflow-y: auto;">
                    ${renderPropertiesPanel()}
                </div>
            </div>
        </div>
    `;
}

/**
 * Initialize resizer for navigation panel
 */
function initializeResizer() {
    const resizer = document.getElementById('data-resizer');
    const navTree = document.getElementById('data-nav-tree');
    
    if (!resizer || !navTree) return;
    
    resizer.addEventListener('mousedown', (e) => {
        dataManagementState.isResizing = true;
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    });
    
    document.addEventListener('mousemove', (e) => {
        if (!dataManagementState.isResizing) return;
        
        const newWidth = e.clientX - navTree.getBoundingClientRect().left;
        if (newWidth >= 200 && newWidth <= 600) {
            dataManagementState.navWidth = newWidth;
            navTree.style.width = newWidth + 'px';
        }
    });
    
    document.addEventListener('mouseup', () => {
        if (dataManagementState.isResizing) {
            dataManagementState.isResizing = false;
            document.body.style.cursor = 'default';
            document.body.style.userSelect = 'auto';
        }
    });
}

/**
 * Change hierarchy view
 */
function changeHierarchy(hierarchy) {
    dataManagementState.currentHierarchy = hierarchy;
    dataManagementState.selectedTask = null;
    renderDataManagementPage();
    initializeResizer();
}

/**
 * Render navigation tree based on current hierarchy
 */
function renderNavigationTree() {
    const tasks = dataManagementState.tasks.filter(t => !t.is_deleted && !t.is_archived);
    
    if (dataManagementState.currentHierarchy === 'category') {
        return renderCategoryTree(tasks);
    } else if (dataManagementState.currentHierarchy === 'subcategory') {
        return renderSubcategoryTree(tasks);
    } else if (dataManagementState.currentHierarchy === 'project') {
        return renderProjectTree(tasks);
    } else if (dataManagementState.currentHierarchy === 'group') {
        return renderGroupTree(tasks);
    } else {
        return renderTasksList(tasks);
    }
}

/**
 * Render Category > Subcategory > Project > Tasks tree
 */
function renderCategoryTree(tasks) {
    const grouped = {};
    
    tasks.forEach(task => {
        const catId = task.category_id || 'uncategorized';
        const catName = lookupData.categories?.find(c => c.cat_id === catId)?.name || 'Uncategorized';
        
        if (!grouped[catId]) grouped[catId] = { name: catName, subcategories: {} };
        
        const subCatId = task.subcategory_id || 'none';
        const subCatName = lookupData.subcategories?.find(sc => sc.scat_id === subCatId)?.name || 'No Subcategory';
        
        if (!grouped[catId].subcategories[subCatId]) {
            grouped[catId].subcategories[subCatId] = { name: subCatName, projects: {} };
        }
        
        const projectId = task.project_id || 'none';
        const projectName = lookupData.projects?.find(p => p.prj_id === projectId)?.name || 'No Project';
        
        if (!grouped[catId].subcategories[subCatId].projects[projectId]) {
            grouped[catId].subcategories[subCatId].projects[projectId] = { name: projectName, tasks: [] };
        }
        
        grouped[catId].subcategories[subCatId].projects[projectId].tasks.push(task);
    });
    
    let html = '<div style="font-size: 14px;">';
    
    Object.entries(grouped).forEach(([catId, category]) => {
        html += `
            <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; color: #2c3e50; margin-bottom: 5px;">
                    <i class="fa-solid fa-folder"></i> ${category.name}
                </div>
                <div style="margin-left: 20px;">
        `;
        
        Object.entries(category.subcategories).forEach(([subCatId, subcategory]) => {
            html += `
                <div style="margin-bottom: 8px;">
                    <div style="color: #34495e; margin-bottom: 3px;">
                        <i class="fa-solid fa-folder-open"></i> ${subcategory.name}
                    </div>
                    <div style="margin-left: 20px;">
            `;
            
            Object.entries(subcategory.projects).forEach(([projectId, project]) => {
                html += `
                    <div style="margin-bottom: 5px;">
                        <div style="color: #7f8c8d; margin-bottom: 2px;">
                            <i class="fa-solid fa-diagram-project"></i> ${project.name}
                        </div>
                        <div style="margin-left: 20px;">
                `;
                
                project.tasks.forEach(task => {
                    const isSelected = dataManagementState.selectedTask?.id === task.id;
                    html += `
                        <div onclick="selectTask(${task.id})" 
                             style="cursor: pointer; padding: 3px 5px; border-radius: 3px; 
                                    background: ${isSelected ? '#e3f2fd' : 'transparent'}; 
                                    color: ${isSelected ? '#1976d2' : '#95a5a6'}; margin-bottom: 2px;">
                            <i class="fa-solid fa-file"></i> ${task.title}
                        </div>
                    `;
                });
                
                html += '</div></div>';
            });
            
            html += '</div></div>';
        });
        
        html += '</div></div>';
    });
    
    html += '</div>';
    return html;
}

/**
 * Render Subcategory > Project > Tasks tree
 */
function renderSubcategoryTree(tasks) {
    const grouped = {};
    
    tasks.forEach(task => {
        const subCatId = task.subcategory_id || 'none';
        const subCatName = lookupData.subcategories?.find(sc => sc.scat_id === subCatId)?.name || 'No Subcategory';
        
        if (!grouped[subCatId]) grouped[subCatId] = { name: subCatName, projects: {} };
        
        const projectId = task.project_id || 'none';
        const projectName = lookupData.projects?.find(p => p.prj_id === projectId)?.name || 'No Project';
        
        if (!grouped[subCatId].projects[projectId]) {
            grouped[subCatId].projects[projectId] = { name: projectName, tasks: [] };
        }
        
        grouped[subCatId].projects[projectId].tasks.push(task);
    });
    
    let html = '<div style="font-size: 14px;">';
    
    Object.entries(grouped).forEach(([subCatId, subcategory]) => {
        html += `
            <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; color: #2c3e50; margin-bottom: 5px;">
                    <i class="fa-solid fa-folder"></i> ${subcategory.name}
                </div>
                <div style="margin-left: 20px;">
        `;
        
        Object.entries(subcategory.projects).forEach(([projectId, project]) => {
            html += `
                <div style="margin-bottom: 5px;">
                    <div style="color: #34495e; margin-bottom: 2px;">
                        <i class="fa-solid fa-diagram-project"></i> ${project.name}
                    </div>
                    <div style="margin-left: 20px;">
            `;
            
            project.tasks.forEach(task => {
                const isSelected = dataManagementState.selectedTask?.id === task.id;
                html += `
                    <div onclick="selectTask(${task.id})" 
                         style="cursor: pointer; padding: 3px 5px; border-radius: 3px; 
                                background: ${isSelected ? '#e3f2fd' : 'transparent'}; 
                                color: ${isSelected ? '#1976d2' : '#7f8c8d'}; margin-bottom: 2px;">
                        <i class="fa-solid fa-file"></i> ${task.title}
                    </div>
                `;
            });
            
            html += '</div></div>';
        });
        
        html += '</div></div>';
    });
    
    html += '</div>';
    return html;
}

/**
 * Render Project > Tasks tree
 */
function renderProjectTree(tasks) {
    const grouped = {};
    
    tasks.forEach(task => {
        const projectId = task.project_id || 'none';
        const projectName = lookupData.projects?.find(p => p.prj_id === projectId)?.name || 'No Project';
        
        if (!grouped[projectId]) grouped[projectId] = { name: projectName, tasks: [] };
        grouped[projectId].tasks.push(task);
    });
    
    let html = '<div style="font-size: 14px;">';
    
    Object.entries(grouped).forEach(([projectId, project]) => {
        html += `
            <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; color: #2c3e50; margin-bottom: 5px;">
                    <i class="fa-solid fa-diagram-project"></i> ${project.name}
                </div>
                <div style="margin-left: 20px;">
        `;
        
        project.tasks.forEach(task => {
            const isSelected = dataManagementState.selectedTask?.id === task.id;
            html += `
                <div onclick="selectTask(${task.id})" 
                     style="cursor: pointer; padding: 3px 5px; border-radius: 3px; 
                            background: ${isSelected ? '#e3f2fd' : 'transparent'}; 
                            color: ${isSelected ? '#1976d2' : '#7f8c8d'}; margin-bottom: 2px;">
                    <i class="fa-solid fa-file"></i> ${task.title}
                </div>
            `;
        });
        
        html += '</div></div>';
    });
    
    html += '</div>';
    return html;
}

/**
 * Render Task Groups > Tasks tree (using text_col_1 as group field)
 */
function renderGroupTree(tasks) {
    const grouped = {};
    
    tasks.forEach(task => {
        const groupName = task.text_col_1 || 'No Group';
        
        if (!grouped[groupName]) grouped[groupName] = [];
        grouped[groupName].push(task);
    });
    
    let html = '<div style="font-size: 14px;">';
    
    Object.entries(grouped).forEach(([groupName, groupTasks]) => {
        html += `
            <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; color: #2c3e50; margin-bottom: 5px;">
                    <i class="fa-solid fa-layer-group"></i> ${groupName}
                </div>
                <div style="margin-left: 20px;">
        `;
        
        groupTasks.forEach(task => {
            const isSelected = dataManagementState.selectedTask?.id === task.id;
            html += `
                <div onclick="selectTask(${task.id})" 
                     style="cursor: pointer; padding: 3px 5px; border-radius: 3px; 
                            background: ${isSelected ? '#e3f2fd' : 'transparent'}; 
                            color: ${isSelected ? '#1976d2' : '#7f8c8d'}; margin-bottom: 2px;">
                    <i class="fa-solid fa-file"></i> ${task.title}
                </div>
            `;
        });
        
        html += '</div></div>';
    });
    
    html += '</div>';
    return html;
}

/**
 * Render flat tasks list
 */
function renderTasksList(tasks) {
    let html = '<div style="font-size: 14px;">';
    
    tasks.forEach(task => {
        const isSelected = dataManagementState.selectedTask?.id === task.id;
        html += `
            <div onclick="selectTask(${task.id})" 
                 style="cursor: pointer; padding: 5px 8px; border-radius: 3px; 
                        background: ${isSelected ? '#e3f2fd' : 'transparent'}; 
                        color: ${isSelected ? '#1976d2' : '#2c3e50'}; margin-bottom: 3px; 
                        border-left: 3px solid ${isSelected ? '#1976d2' : 'transparent'};">
                <i class="fa-solid fa-file"></i> ${task.title}
            </div>
        `;
    });
    
    html += '</div>';
    return html;
}

/**
 * Select a task
 */
function selectTask(taskId) {
    const task = dataManagementState.tasks.find(t => t.id === taskId);
    dataManagementState.selectedTask = task;
    
    document.getElementById('data-detail-view').innerHTML = renderDetailView();
    document.getElementById('data-properties-panel').innerHTML = renderPropertiesPanel();
    
    const navTree = document.getElementById('data-nav-tree');
    navTree.innerHTML = renderNavigationTree();
}

/**
 * Render detail view with inline editing - Only Description and Comments
 */
function renderDetailView() {
    if (!dataManagementState.selectedTask) {
        return `
            <div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #95a5a6;">
                <div style="text-align: center;">
                    <i class="fa-solid fa-hand-pointer fa-3x" style="margin-bottom: 20px;"></i>
                    <p style="font-size: 18px;">Select a task from the navigation tree</p>
                </div>
            </div>
        `;
    }
    
    const task = dataManagementState.selectedTask;
    
    return `
        <div style="max-width: 900px;">
            <!-- Header with Save/Delete buttons -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px;">
                <h2 style="margin: 0; color: #2c3e50;">${task.title}</h2>
                <div style="display: flex; gap: 10px;">
                    <button onclick="saveDataTaskChanges()" 
                            style="padding: 8px 16px; background: #27ae60; color: white; border: none; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-save"></i> Save
                    </button>
                    <button onclick="deleteDataTask(${task.id})" 
                            style="padding: 8px 16px; background: #e74c3c; color: white; border: none; border-radius: 4px; cursor: pointer; display: flex; align-items: center; gap: 5px;">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                </div>
            </div>
            
            <!-- Editable Fields: Description and Comments Only -->
            <div style="background: #f8f9fa; padding: 25px; border-radius: 8px; margin-bottom: 20px;">
                <h3 style="margin-top: 0; color: #34495e; border-bottom: 2px solid #dee2e6; padding-bottom: 10px; margin-bottom: 20px;">Task Information</h3>
                
                <!-- Description Field -->
                <div style="margin-bottom: 25px;">
                    <label style="display: block; font-weight: 600; color: #2c3e50; margin-bottom: 8px; font-size: 14px;">
                        Description
                    </label>
                    <textarea id="edit-description" 
                              style="width: 100%; min-height: 150px; padding: 12px; border: 1px solid #ced4da; border-radius: 4px; 
                                     font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
                                     font-size: 14px; resize: vertical;"
                              placeholder="Enter task description...">${task.text_col_10 || ''}</textarea>
                </div>
                
                <!-- Comments Field -->
                <div style="margin-bottom: 0;">
                    <label style="display: block; font-weight: 600; color: #2c3e50; margin-bottom: 8px; font-size: 14px;">
                        Comments
                    </label>
                    <textarea id="edit-comments" 
                              style="width: 100%; min-height: 150px; padding: 12px; border: 1px solid #ced4da; border-radius: 4px; 
                                     font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
                                     font-size: 14px; resize: vertical;"
                              placeholder="Enter comments...">${task.text_col_9 || ''}</textarea>
                </div>
            </div>
        </div>
    `;
}

/**
 * Save task changes from data management page
 */
function saveDataTaskChanges() {
    if (!dataManagementState.selectedTask) return;
    
    const taskId = dataManagementState.selectedTask.id;
    const description = document.getElementById('edit-description')?.value || '';
    const comments = document.getElementById('edit-comments')?.value || '';
    
    const updates = {
        text_col_10: description,  // Description
        text_col_9: comments        // Comments
    };
    
    fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
    })
    .then(response => response.json())
    .then(() => {
        // Update local state
        dataManagementState.selectedTask.text_col_10 = description;
        dataManagementState.selectedTask.text_col_9 = comments;
        
        // Update in tasks array
        const taskIndex = dataManagementState.tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            dataManagementState.tasks[taskIndex].text_col_10 = description;
            dataManagementState.tasks[taskIndex].text_col_9 = comments;
        }
        
        alert('Task updated successfully!');
    })
    .catch(error => {
        console.error('Error saving task:', error);
        alert('Failed to save task');
    });
}

/**
 * Switch tabs in properties panel
 */
function switchDataTab(tab) {
    dataManagementState.currentTab = tab;
    document.getElementById('data-properties-panel').innerHTML = renderPropertiesPanel();
}

/**
 * Render properties panel with tabs
 */
function renderPropertiesPanel() {
    if (!dataManagementState.selectedTask) return '';
    
    const task = dataManagementState.selectedTask;
    const currentTab = dataManagementState.currentTab;
    
    return `
        <div style="padding: 0;">
            <!-- Tab Headers -->
            <div style="display: flex; border-bottom: 2px solid #dee2e6; background: #f8f9fa;">
                <div onclick="switchDataTab('properties')" 
                     style="flex: 1; padding: 12px; text-align: center; cursor: pointer; font-weight: 500; font-size: 13px;
                            background: ${currentTab === 'properties' ? 'white' : 'transparent'}; 
                            color: ${currentTab === 'properties' ? '#4a90e2' : '#7f8c8d'};
                            border-bottom: ${currentTab === 'properties' ? '2px solid #4a90e2' : 'none'}; margin-bottom: ${currentTab === 'properties' ? '-2px' : '0'};">
                    Properties
                </div>
                <div onclick="switchDataTab('category')" 
                     style="flex: 1; padding: 12px; text-align: center; cursor: pointer; font-weight: 500; font-size: 13px;
                            background: ${currentTab === 'category' ? 'white' : 'transparent'}; 
                            color: ${currentTab === 'category' ? '#4a90e2' : '#7f8c8d'};
                            border-bottom: ${currentTab === 'category' ? '2px solid #4a90e2' : 'none'}; margin-bottom: ${currentTab === 'category' ? '-2px' : '0'};">
                    Category
                </div>
                <div onclick="switchDataTab('dates')" 
                     style="flex: 1; padding: 12px; text-align: center; cursor: pointer; font-weight: 500; font-size: 13px;
                            background: ${currentTab === 'dates' ? 'white' : 'transparent'}; 
                            color: ${currentTab === 'dates' ? '#4a90e2' : '#7f8c8d'};
                            border-bottom: ${currentTab === 'dates' ? '2px solid #4a90e2' : 'none'}; margin-bottom: ${currentTab === 'dates' ? '-2px' : '0'};">
                    Dates
                </div>
            </div>
            
            <!-- Tab Content -->
            <div style="padding: 20px;">
                ${currentTab === 'properties' ? renderPropertiesTab(task) : ''}
                ${currentTab === 'category' ? renderCategoryTab(task) : ''}
                ${currentTab === 'dates' ? renderDatesTab(task) : ''}
            </div>
        </div>
    `;
}

/**
 * Render Properties Tab
 */
function renderPropertiesTab(task) {
    return `
        <!-- Status Badge -->
        <div style="margin-bottom: 15px;">
            <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 5px; text-transform: uppercase; font-weight: 600;">Status</div>
            <div style="padding: 5px 10px; background: #3498db; color: white; border-radius: 4px; text-align: center; font-weight: 500; font-size: 12px;">
                ${task.status_name}
            </div>
        </div>
        
        <!-- Priority Badge -->
        ${task.priority_name ? `
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 5px; text-transform: uppercase; font-weight: 600;">Priority</div>
                <div style="padding: 5px 10px; background: ${getPriorityColor(task.priority_name)}; color: white; border-radius: 4px; text-align: center; font-weight: 500; font-size: 12px;">
                    ${task.priority_name}
                </div>
            </div>
        ` : ''}
        
        <!-- Environment -->
        ${task.environment_name ? `
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Environment</div>
                <div style="color: #2c3e50; font-size: 13px;">
                    <i class="fa-solid fa-server"></i> ${task.environment_name}
                </div>
            </div>
        ` : ''}
        
        <!-- Stage -->
        ${task.stage_name ? `
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Stage</div>
                <div style="color: #2c3e50; font-size: 13px;">
                    <i class="fa-solid fa-tasks"></i> ${task.stage_name}
                </div>
            </div>
        ` : ''}
    `;
}

/**
 * Render Category Tab
 */
function renderCategoryTab(task) {
    const category = lookupData.categories?.find(c => c.cat_id === task.category_id);
    const subcategory = lookupData.subcategories?.find(sc => sc.scat_id === task.subcategory_id);
    const project = lookupData.projects?.find(p => p.prj_id === task.project_id);
    
    return `
        ${category ? `
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Category</div>
                <div style="color: #2c3e50; font-weight: 500; font-size: 13px;">
                    <i class="fa-solid fa-folder"></i> ${category.name}
                </div>
            </div>
        ` : ''}
        
        ${subcategory ? `
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Subcategory</div>
                <div style="color: #2c3e50; font-weight: 500; font-size: 13px;">
                    <i class="fa-solid fa-folder-open"></i> ${subcategory.name}
                </div>
            </div>
        ` : ''}
        
        ${project ? `
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Project</div>
                <div style="color: #2c3e50; font-weight: 500; font-size: 13px;">
                    <i class="fa-solid fa-diagram-project"></i> ${project.name}
                </div>
            </div>
        ` : ''}
        
        ${!category && !subcategory && !project ? `
            <div style="color: #95a5a6; text-align: center; padding: 20px; font-size: 13px;">
                <i class="fa-solid fa-inbox"></i><br>
                No categorization set
            </div>
        ` : ''}
    `;
}

/**
 * Render Dates Tab
 */
function renderDatesTab(task) {
    return `
        <div style="font-size: 13px;">
            <div style="margin-bottom: 15px;">
                <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Created</div>
                <div style="color: #2c3e50;">
                    ${task.created_at ? new Date(task.created_at).toLocaleString() : '-'}
                </div>
            </div>
            
            ${task.due_date ? `
                <div style="margin-bottom: 15px;">
                    <div style="font-size: 11px; color: #7f8c8d; margin-bottom: 3px; text-transform: uppercase; font-weight: 600;">Due Date</div>
                    <div style="color: #2c3e50;">
                        ${new Date(task.due_date).toLocaleDateString()}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

/**
 * Get priority color
 */
function getPriorityColor(priority) {
    if (!priority) return '#95a5a6';
    const p = priority.toLowerCase();
    if (p === 'critical') return '#e74c3c';
    if (p === 'high') return '#e67e22';
    if (p === 'medium') return '#f39c12';
    if (p === 'low') return '#27ae60';
    return '#95a5a6';
}

/**
 * Delete task from data management page
 */
function deleteDataTask(taskId) {
    if (!confirm('Move this task to trash?')) return;
    
    fetch(`/api/tasks/${taskId}`, { method: 'DELETE' })
    .then(response => response.json())
    .then(() => {
        initializeDataManagementPage();
    })
    .catch(error => {
        console.error('Error deleting task:', error);
        alert('Failed to delete task');
    });
}

