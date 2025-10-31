import { slog } from "../slog";

/**
 * @class ErrorToastView
 * Custom element that renders the workspace modal.
 * Displays a list of workspaces the user can select.
 */
export class ErrorToastView extends HTMLElement {
  constructor() {
    super();
    slog.info("ErrorToastView Initializing");
    const shadow = this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        .error-toast-container {
            position: fixed;
            top: 10px;   
            left: 10px;  
            z-index: 999;  
        }

        .error-toast-item {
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

        .dismiss-err-toast-button {
          cursor: pointer;                   
          font-size: 1.5rem;                 
          color: #666;                        
          font-weight: bold;                  
          transition: color 0.3s;             
          background: none;                   
          border: none;                       
          padding: 0;                          
        }

        .dismiss-err-toast-button:hover {
          color: #e0e0e0; /* Lightens the color on hover */
        }
        

      </style>

        <section class="error-toast-container"></section>

    `;

    window.addEventListener("errorToastRequested", (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      const message = customEvent.detail.message;
      this.showToast(message);
    });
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
      ".error-toast-container",
    ) as HTMLElement;

    const toast = document.createElement("section");
    toast.classList.add("error-toast-item");
    toast.innerText = message;

    const toastDismissBtn = document.createElement("button");
    toastDismissBtn.classList.add("dismiss-err-toast-button");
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
    const toast = this.shadowRoot?.querySelector(
      ".error-toast-item",
    ) as HTMLElement;
    if (toast) {
      toast.parentNode?.removeChild(toast);
    }
  }
}

customElements.define("error-toast-view", ErrorToastView);
