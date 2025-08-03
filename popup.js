document.addEventListener('DOMContentLoaded', () => {
    const saveButton = document.getElementById('save-workspace');
    const workspaceNameInput = document.getElementById('workspace-name');
    const workspacesListDiv = document.getElementById('workspaces-list');
    const noWorkspacesMessage = document.getElementById('no-workspaces-message');

    /**
     * Fetches all saved workspaces from Chrome's sync storage and displays them in the popup.
     */
    const loadWorkspaces = () => {
        // Use chrome.storage.sync to allow workspaces to be synced across devices.
        chrome.storage.sync.get(['workspaces'], (result) => {
            const workspaces = result.workspaces || [];
            
            // Clear the current list before rendering the new one.
            workspacesListDiv.innerHTML = ''; 

            if (workspaces.length === 0) {
                noWorkspacesMessage.style.display = 'block';
            } else {
                noWorkspacesMessage.style.display = 'none';
                workspaces.forEach((workspace, index) => {
                    const workspaceElement = createWorkspaceElement(workspace, index);
                    workspacesListDiv.appendChild(workspaceElement);
                });
            }
        });
    };

    /**
     * Creates the HTML element for a single workspace item.
     * @param {object} workspace - The workspace object { name, tabs }.
     * @param {number} index - The index of the workspace in the array.
     * @returns {HTMLElement} - The div element representing the workspace.
     */
    const createWorkspaceElement = (workspace, index) => {
        const element = document.createElement('div');
        element.className = 'flex items-center justify-between p-3 bg-white rounded-lg shadow-sm border border-gray-200';
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = workspace.name;
        nameSpan.className = 'font-medium text-gray-800 truncate';
        
        const buttonGroup = document.createElement('div');
        buttonGroup.className = 'flex items-center gap-2';

        // --- Open Button ---
        const openButton = document.createElement('button');
        openButton.textContent = 'Open';
        openButton.className = 'px-3 py-1 text-sm font-semibold bg-green-500 text-white rounded-md hover:bg-green-600 transition';
        openButton.addEventListener('click', () => openWorkspace(workspace.tabs));

        // --- Delete Button ---
        const deleteButton = document.createElement('button');
        deleteButton.textContent = 'Delete';
        deleteButton.className = 'px-3 py-1 text-sm font-semibold bg-red-500 text-white rounded-md hover:bg-red-600 transition';
        deleteButton.addEventListener('click', () => deleteWorkspace(index));

        buttonGroup.appendChild(openButton);
        buttonGroup.appendChild(deleteButton);
        element.appendChild(nameSpan);
        element.appendChild(buttonGroup);

        return element;
    };

    /**
     * Saves the current set of tabs as a new workspace.
     */
    const saveWorkspace = () => {
        const workspaceName = workspaceNameInput.value.trim();
        if (!workspaceName) {
            // You can implement a more user-friendly notification here if you like.
            console.error("Workspace name cannot be empty.");
            workspaceNameInput.focus();
            return;
        }

        // Query for all tabs in the current window.
        chrome.tabs.query({ currentWindow: true }, (tabs) => {
            // Filter out non-http/https tabs (e.g., chrome://, file://)
            const urls = tabs
                .map(tab => tab.url)
                .filter(url => url.startsWith('http://') || url.startsWith('https://'));

            if (urls.length === 0) {
                console.warn("No savable tabs found in the current window.");
                return;
            }

            const newWorkspace = {
                name: workspaceName,
                tabs: urls
            };

            // Get existing workspaces, add the new one, and save back to storage.
            chrome.storage.sync.get({ workspaces: [] }, (result) => {
                const workspaces = result.workspaces;
                
                // Check if a workspace with the same name already exists and overwrite it.
                const existingIndex = workspaces.findIndex(ws => ws.name === workspaceName);
                if (existingIndex > -1) {
                    workspaces[existingIndex] = newWorkspace;
                } else {
                    workspaces.push(newWorkspace);
                }

                chrome.storage.sync.set({ workspaces }, () => {
                    console.log(`Workspace "${workspaceName}" saved.`);
                    workspaceNameInput.value = ''; // Clear input field
                    loadWorkspaces(); // Refresh the list
                });
            });
        });
    };

    /**
     * Opens all tabs from a given workspace in a new window.
     * @param {string[]} urls - An array of URLs to open.
     */
    const openWorkspace = (urls) => {
        // chrome.windows.create can open multiple tabs at once.
        chrome.windows.create({ url: urls }, (window) => {
            console.log("Workspace opened in a new window.", window);
        });
    };

    /**
     * Deletes a workspace by its index.
     * @param {number} index - The index of the workspace to delete.
     */
    const deleteWorkspace = (index) => {
        chrome.storage.sync.get({ workspaces: [] }, (result) => {
            const workspaces = result.workspaces;
            workspaces.splice(index, 1); // Remove the workspace at the given index
            chrome.storage.sync.set({ workspaces }, () => {
                console.log("Workspace deleted.");
                loadWorkspaces(); // Refresh the list
            });
        });
    };

    // --- Event Listeners ---
    saveButton.addEventListener('click', saveWorkspace);
    
    // Allow saving by pressing Enter in the input field
    workspaceNameInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            saveWorkspace();
        }
    });

    // Initial load of workspaces when the popup is opened.
    loadWorkspaces();
});
