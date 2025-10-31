import { slog } from "../slog";

/**
 * @class WorkspaceView
 * Custom element that renders the workspace modal.
 * Displays a list of workspaces the user can select.
 */
export class WorkspaceView extends HTMLElement {
  private workspaceList: HTMLElement;
  private createWorkspaceInput: HTMLInputElement;

  constructor() {
    super();
    slog.info("WorkspaceView Initializing");
    const shadow = this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        .modal {
          display: none; /* hidden until we click 'workspaces'*/
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.6);
          backdrop-filter: blur(2px);
          justify-content: center;
          align-items: center;
          z-index: 999;
        }
        
        .workspace-container {
          background-color: #fff;
          padding: 2rem;
          border-radius: 8px;
          box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.2);
          max-width: 600px;
          width: 100%;
          overflow-y: auto;
          max-height: 80vh;
          position: relative;
        }
        
        .workspace-title {
          font-size: 2rem;
          margin-bottom: 1rem;
          color: #333;
        }
        
        .workspace-list {
          list-style: none;
          padding: 0;
        }
        
        .workspace-item{
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem;
          margin-bottom: 0.5rem;
          background-color: #f5f5f5;
          border-radius: 8px;
          cursor: pointer;
          transition: background-color 0.3s;
        }

        .create-workspace-button {
          width: 94%;
          align-items: center;
          display: flex;
          font-size: 15px;
          padding: 1rem;
          bottom: 1rem;
          border-radius: 8px;
          border: 2px solid #666666;
          background-color: #f5f5f5;
          box-shadow: none;
        }
        
        .workspace-item:hover, .create-workspace-button:hover {
          background-color: #e0e0e0;
        }
        
        .close-button, .refresh-button {
          position: absolute;
          top: 1rem;
          cursor: pointer;
          font-size: 2rem;
          color: #666;
          font-weight: bold;
          transition: color 0.3s;
        }

        .close-button:hover, .refresh-button:hover {
          color: #e0e0e0;
        }

        .close-button {
          right: 2rem;
        }

        .refresh-button {
          left: 2rem;
        }

        .delete-workspace-btn {
          display: flex;
          background: none;
          border: none;
          font-size: 1rem;
          cursor: pointer;
          margin-left: auto;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          padding: 0.5rem;
          transition: color 0.3s;
          transition: background-color 0.3s;
        }

        .delete-workspace-btn:hover {
          color: #f84c4c;
          background-color: #666666;
        }

        .create-workspace-button::placeholder{
          font-style: italic;
          color: #666666;
        }

        .toast-container {
          position: relative; 
          margin-top: 10px; 
          z-index: 999;
        }

        .toast-item {
          padding: 0.7rem;
          cursor: pointer;
          transition: background-color 0.3s;
          background-color: #faa0a0;                     
          border-radius: 5px;                
          font-size: 14px;                        
          margin-bottom: 0.5rem;                
          display: flex;                      
          align-items: center;                
          justify-content: space-between;     
        }

        .dismiss-toast-button {
          cursor: pointer;                   
          font-size: 1.5rem;                 
          color: #666;                        
          font-weight: bold;                  
          transition: color 0.3s;             
          background: none;                   
          border: none;                       
          padding: 0;                          
        }

        .dismiss-toast-button:hover {
          color: #e0e0e0; /* Lightens the color on hover */
        }
        

      </style>

      <section class="modal">
        <section class="workspace-container">
          <section class="close-button" aria-label="Close Workspaces Modal" title="Close Workspaces Modal">&times;</section>
          <section class="refresh-button" aria-label="Refresh Workspaces" title="Refresh Workspaces">&#x21bb;</section>
          <h1 class="workspace-title">Workspaces</h1>
          <section class="create-workspace-input">
              <input type="text" class="create-workspace-button" id="createWorkspaceButton" 
              aria-label="Create Workspace Button" placeholder="Create a new workspace...">
          </section>
          <section class="toast-container"></section>
          <ul class="workspace-list" id="workspaceList">
            <li class="no-workspaces">No workspaces available. Please create a new workspace.</li>
          </ul>
        </section>
      </section>
    `;

    this.workspaceList = shadow.getElementById("workspaceList") as HTMLElement;

    this.createWorkspaceInput = shadow.getElementById(
      "createWorkspaceButton",
    ) as HTMLInputElement;
    this.createWorkspaceInput.addEventListener(
      "keydown",
      (event: KeyboardEvent) => {
        if (event.key === "Enter") {
          this.dispatchCreateWorkspace(this.createWorkspaceInput.value.trim());
        }
      },
    );

    // Close button functionality
    const closeButton = shadow.querySelector(".close-button") as HTMLElement;
    closeButton.addEventListener("click", () => this.hideModal());

    // Refresh button functionality
    const refreshButton = shadow.querySelector(
      ".refresh-button",
    ) as HTMLElement;
    refreshButton.addEventListener("click", () => this.refreshWorkspaces());

    // Listen for the openWorkspaces event
    window.addEventListener("openWorkspaces", () => this.showModal());

    window.addEventListener("workspaceToastRequested", (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      const message = customEvent.detail.message;
      this.showToast(message);
    });
  }

  /**
   * Shows the workspace modal.
   */
  showModal() {
    const modal = this.shadowRoot?.querySelector(".modal") as HTMLElement;
    modal.style.display = "flex";

    // Dispatch an event to request workspaces
    this.dispatchEvent(
      new CustomEvent("loadWorkspacesRequested", {
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Hides the workspace modal.
   */
  hideModal() {
    const modal = this.shadowRoot?.querySelector(".modal") as HTMLElement;
    modal.style.display = "none";
  }

  /**
   * Displays a toast notification with a message and a dismiss button.
   *
   * This method creates a section element representing the toast, applies relevant styles,
   * and appends it to the toast container in the shadow DOM. A dismiss button is also created
   * and attached to the toast, allowing users to close the notification.
   *
   * @param {string} message - The message to be displayed in the toast notification.
   */
  showToast(message: string) {
    const toastContainer = this.shadowRoot?.querySelector(
      ".toast-container",
    ) as HTMLElement;

    const toast = document.createElement("section");
    toast.classList.add("toast-item");
    toast.innerText = message;

    const toastDismissBtn = document.createElement("button");
    toastDismissBtn.classList.add("dismiss-toast-button");
    toastDismissBtn.innerHTML = "&times;";
    toastDismissBtn.setAttribute("aria-label", "Dismiss toast");
    toastDismissBtn.addEventListener("click", () => this.dismissToast());

    toast.appendChild(toastDismissBtn);
    toastContainer.appendChild(toast);
  }

  /**
   * Dismisses the currently displayed toast notification.
   *
   * This method finds the first toast item in the shadow DOM and removes it from its parent node.
   * It ensures that the notification is cleared when the dismiss button is clicked.
   */
  dismissToast() {
    const toast = this.shadowRoot?.querySelector(".toast-item") as HTMLElement;
    if (toast) {
      toast.parentNode?.removeChild(toast);
    }
  }

  /**
   * Refreshes the workspace list by dispatching a loadWorkspacesRequested event.
   */
  refreshWorkspaces() {
    slog.info("Refreshing workspace list");
    this.dispatchEvent(
      new CustomEvent("loadWorkspacesRequested", {
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   * Dispatches an event to create a new workspace.
   *
   * If the workspace name is valid, it logs the creation event and dispatches a `createWorkspace`
   * event with the workspace name. If the workspace name is empty, it triggers a toast notification.
   *
   * @param {string} workspaceName - The name of the workspace to be created.
   */
  dispatchCreateWorkspace(workspaceName: string) {
    if (workspaceName) {
      slog.info("Creating workspace: ", ["workspaceName", workspaceName]);
      this.dispatchEvent(
        new CustomEvent("createWorkspace", {
          detail: { workspaceName: workspaceName },
          bubbles: true,
          composed: true,
        }),
      );
      this.createWorkspaceInput.value = ""; // Clear the input field
    } else {
      window.dispatchEvent(
        new CustomEvent("workspaceToastRequested", {
          detail: {
            message: "Workspace name cannot be empty.",
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /**
   * Updates the workspace list with the provided workspaces.
   * @param {Array<{ id: string; name: string }>} workspaces - List of workspaces to display.
   */
  updateWorkspaces(workspaces: Array<{ id: string; name: string }>): void {
    // Clear existing workspaces
    this.workspaceList.innerHTML = "";

    if (workspaces.length === 0) {
      const noWorkspaceItem = document.createElement("li");
      noWorkspaceItem.className = "no-workspaces";
      noWorkspaceItem.textContent =
        "No workspaces available. Please create a new workspace.";
      this.workspaceList.appendChild(noWorkspaceItem);
      return;
    }

    // Populate the workspace list
    workspaces.forEach((workspace) => {
      const listItem = document.createElement("li");
      listItem.className = "workspace-item";
      listItem.textContent = workspace.name;
      listItem.dataset.id = workspace.id;

      // Add click handler to select the workspace
      listItem.addEventListener("click", () => {
        // Dispatch a custom event when a workspace is selected
        this.dispatchEvent(
          new CustomEvent("tryWorkspaceSelected", {
            detail: { workspaceId: workspace.id },
            bubbles: true,
            composed: true,
          }),
        );
      });

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "delete-workspace-btn";
      deleteBtn.innerHTML = `<iconify-icon class="delete-icon" icon="tabler:trash" aria-label="Delete Workspace"></iconify-icon>`;
      deleteBtn.ariaLabel = "Delete Workspace Button";
      deleteBtn.title = "Delete Workspace";

      //Handle the delete button click
      deleteBtn.addEventListener("click", (e) => {
        slog.info("delete-workspace-clicked");
        e.stopPropagation();
        // Dispatch a custom event when the delete button to a workspace is clicked
        this.dispatchEvent(
          new CustomEvent("deleteWorkspaceClicked", {
            detail: { workspaceId: workspace.id },
            bubbles: true,
            composed: true,
          }),
        );
      });

      listItem.appendChild(deleteBtn);

      this.workspaceList.appendChild(listItem);
    });
  }
}

// Define the custom element
customElements.define("workspace-view", WorkspaceView);
