import { slog } from "../slog";

/**
 * @class ChannelView
 * Custom element that renders the channel modal.
 * Displays a list of channels the user can select.
 */
export class ChannelView extends HTMLElement {
  private channelList: HTMLElement;
  private createChannelInput: HTMLInputElement;
  private parentWorkspace: HTMLElement;
  private selectedChannel: HTMLElement | null = null;

  constructor() {
    super();
    slog.info("ChannelView Initializing");
    const shadow = this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        .channel-view {
          background-color: #F5F5F5;
          position: fixed;
          top: 60px;  
          left: 0;
          width: 270px;  
          height: 700px;
          
          padding: 1rem;
          z-index: 998;
        }

        .channel-container {
          display: flex;
          flex-direction: column;
          position: fixed;
          top: 50px;  
          left: 0;
          width: 270px;  
          height: 600px;  
          background-color: #f8f4f4;
          padding: 1rem;
          z-index: 999;
          overflow: hidden;
        }

        .channel-header-container {
          display: flex;
          align-items: center;
          top: 3rem;
        }

        .workspace-name {
          font-size: 1.5rem;
          left: 1rem;
          color: #302c4c;
          white-space: normal;       
        }

        .refresh-channel-button {
          position: absolute;
          right: 0.5rem;
          cursor: pointer;
          font-size: 1.5rem;
          color: #302c4c;
          border-radius: 50%;
          padding: 0.5rem;
          transition: background-color 0.3s;
          transition: color 0.3s;
        }

        .refresh-channel-button:hover {
          background-color: #e0e0e0;
        }

        .channel-list {
          list-style: none;
          padding: 0;
          margin: 0;
          overflow-y: auto;
          flex: 1;
          width: 270px; 
        }

        .channel-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem;
          margin-bottom: 0.5rem;
          background-color: white;
          border-radius: 8px;
          cursor: pointer;
          transition: background-color 0.3s;
          white-space: nowrap;
        }

        .create-channel-button {
          font-size: 15px;
          color: #282b28;
          position: fixed;
          padding: 1rem;
          width: 235px;
          bottom: 1rem;
          border-radius: 8px;
          border: 2px solid #302c4c;
          background-color: white;
          z-index: 1000;
          box-shadow: none;
        }

        .create-channel-button::placeholder {
          font-style: italic;
          color: #aaa;
        }

        .create-channel-button:hover {
          border-color: #f84c4c;
        }
        
        .channel-item:hover {
          background-color: #e0e0e0;
        }

        .channel-item.selected {
          background-color: #302c4c; 
          color: #ffffff; 
        }

        .channel-item.selected .delete-channel-button {
          color: #ffffff; 
        }

        .delete-channel-button {
          color: #666666;
          background: none;
          border: none;
          font-size: 1rem;
          cursor: pointer;
          margin-left: auto;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          padding: 0.5rem;
          transition: color 0.3s;
          transition: background-color 0.3s;
        }

        .delete-channel-button:hover {
          color: #f84c4c;
          background-color: #666666;
        }

        .channel-input {
          position: fixed;
          bottom: 0; 
          left: 0;
          width: 250px; 
          padding: 1rem;
          z-index: 1000; 
        }

        .toast-container {
          position: fixed;
          bottom: 70px;
          width: 270px;
          z-index: 999;     
          overflow-y: auto;   
          max-height: 8%;
        }

        .toast-item {
          top: 0;
          padding: 0.5rem;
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
          color: #e0e0e0; 
        }

      </style>
      <section class="channel-view">
        <section class="channel-container">
          <section class="channel-header-container">
            <h1 class="workspace-name" id="workspaceName"></h1>
            <iconify-icon class="refresh-channel-button" icon="weui:refresh-filled" aria-label="Refresh Channels"></iconify-icon>
          </section>
          <ul class="channel-list" id="channelList">
            <li class="no-channels">No channels available. Please create a new channel.</li>
          </ul>
          <section class="toast-container"></section>
          <section class="channel-input">
            <input type="text" class="create-channel-button" id="createChannelButton" 
            aria-label="Create Channel Button" placeholder="Create a new channel...">
          </section>
        </section>
      </section>
    `;

    this.parentWorkspace = shadow.getElementById(
      "workspaceName",
    ) as HTMLElement;
    this.channelList = shadow.getElementById("channelList") as HTMLElement;

    this.createChannelInput = shadow.getElementById(
      "createChannelButton",
    ) as HTMLInputElement;
    this.createChannelInput.addEventListener(
      "keydown",
      (event: KeyboardEvent) => {
        if (event.key === "Enter") {
          this.dispatchCreateChannel();
        }
      },
    );

    // Refresh button functionality
    const refreshButton = shadow.querySelector(
      ".refresh-channel-button",
    ) as HTMLElement;
    refreshButton.addEventListener("click", () => this.refreshChannels());

    window.addEventListener("workspaceSelected", () => this.showChannels());

    window.addEventListener("workspaceDeleted", () => this.hideChannels());

    window.addEventListener("currentChannelDeleted", () =>
      this.setNullSelectedChannel(),
    );

    window.addEventListener("channelToastRequested", (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      const message = customEvent.detail.message;
      this.showToast(message);
    });

    // // create new channel
    // const createChannelButton = shadow.querySelector(
    //   ".create-channel-button",
    // ) as HTMLElement;
    // createChannelButton.addEventListener("click", () => this.openCreateChannelModal());
  }

  /**
   * Displays the channels.
   */
  showChannels() {
    const channelView = this.shadowRoot?.querySelector(
      ".channel-view",
    ) as HTMLElement;
    if (channelView) {
      // Shows the channels
      channelView.style.display = "flex";
    }
  }

  /**
   * Hides channels from view.
   */
  hideChannels() {
    const channelView = this.shadowRoot?.querySelector(
      ".channel-view",
    ) as HTMLElement;
    if (channelView) {
      // Hide the channels
      channelView.style.display = "none";
    }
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
    toastDismissBtn.setAttribute("aria-label", "Dismiss Toast Button");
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
   * Creates channel modal.
   */
  dispatchCreateChannel() {
    slog.info("Creating channel in view");
    const channelName = this.createChannelInput.value.trim();
    if (channelName) {
      slog.info("Creating channel: ", ["channelName", channelName]);
      this.dispatchEvent(
        new CustomEvent("createChannel", {
          detail: { channelName },
          bubbles: true,
          composed: true,
        }),
      );
      this.createChannelInput.value = "";
    } else {
      window.dispatchEvent(
        new CustomEvent("channelToastRequested", {
          detail: {
            message: "Channel name cannot be empty",
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /**
   * Refreshes the channel list by dispatching a loadChannelsRequested event.
   */
  refreshChannels() {
    slog.info("Refreshing channels list");
    const selectedChannelId = this.selectedChannel;

    this.dispatchEvent(
      new CustomEvent("loadChannelsRequested", {
        detail: { selectedChannelId },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /**
   *
   * Gets the current selected channel.
   * @returns string representing the id of the selected channel.
   */
  getCurrentChannel(): string {
    return this.selectedChannel ? this.selectedChannel.dataset.id || "" : "";
  }

  setNullSelectedChannel() {
    this.selectedChannel?.classList.remove("selected");
    this.selectedChannel = null;
  }

  /**
   * Updates the channel list with the provided channels.
   * @param {Array<{ id: string; name: string }>} channels - List of channels to display.
   */
  updateChannels(channels: Array<{ id: string; name: string }>): void {
    // Clear existing channels
    this.channelList.innerHTML = "";

    if (channels.length === 0) {
      this.channelList.innerHTML = `<li class="no-channels">No Channels available. Please create a new channel.</li>`;
      window.dispatchEvent(new CustomEvent("currentChannelDeleted"));
      return;
    }

    let previousChannelId: string = "";

    // Populate the channel list
    channels.forEach((channel) => {
      const listItem = document.createElement("li");
      listItem.className = "channel-item";
      listItem.dataset.id = channel.id;
      listItem.dataset.name = channel.name;

      // Add the channel name
      if (channel.name.length > 23) {
        listItem.textContent = channel.name.substring(0, 23) + "...";
      } else {
        listItem.textContent = channel.name;
      }

      // Reapply the selected channel if it exists
      if (channel.id === this.selectedChannel?.dataset.id) {
        previousChannelId = this.selectedChannel?.dataset.id;
      }

      // Use <button> for the delete button
      const deleteChannelButton = document.createElement("button");
      deleteChannelButton.className = "delete-channel-button";
      deleteChannelButton.innerHTML = `
      <iconify-icon icon="tabler:trash" aria-label="Delete Channel"></iconify-icon>
    `;
      deleteChannelButton.title = "Delete Channel";

      // Add click handler to delete the channel
      deleteChannelButton.addEventListener("click", (event) => {
        event.stopPropagation(); // Prevent triggering channel selection
        this.dispatchEvent(
          new CustomEvent("deleteChannel", {
            detail: { channelName: channel.name },
            bubbles: true,
            composed: true,
          }),
        );
      });

      // Append elements to the list item
      //listItem.appendChild(document.createTextNode(channel.name)); // Use raw text for the name
      listItem.appendChild(deleteChannelButton);

      // Add click handler to select the channel
      listItem.addEventListener("click", () => {
        // If the channel is already selected, do nothing
        if (this.selectedChannel === listItem) {
          return;
        }

        if (this.selectedChannel) {
          this.selectedChannel.classList.remove("selected");
        }

        // Make the selcted channel visually distinct
        listItem.classList.add("selected");
        this.selectedChannel = listItem;

        // Dispatch a custom event when a channel is selected
        this.dispatchEvent(
          new CustomEvent("tryChannelSelected", {
            detail: { channelId: channel.id },
            bubbles: true,
            composed: true,
          }),
        );
      });

      // Check if this channel is the previously selected channel
      if (channel.id === previousChannelId) {
        listItem.classList.add("selected");
        this.selectedChannel = listItem;
      }

      this.channelList.appendChild(listItem);
    });

    if (previousChannelId === "") {
      window.dispatchEvent(new CustomEvent("currentChannelDeleted"));
    }
  }

  /**
   * Sets the workspace name and truncates with ellipses if too long to display.
   * @param parentWorkspace - The name of the parent workspace.
   */
  async setWorkspaceName(parentWorkspace: string) {
    if (parentWorkspace.length > 16) {
      this.parentWorkspace.textContent =
        parentWorkspace.substring(0, 16) + "...";
    } else {
      this.parentWorkspace.textContent = parentWorkspace;
    }
  }
}

// Define the custom element
customElements.define("channel-view", ChannelView);
