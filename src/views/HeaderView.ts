import { slog } from "../slog";

/**
 * @class HeaderView
 * Displays the main header at the top of the application.
 * Includes a title and other elements like user profile or settings.
 */
export class HeaderView extends HTMLElement {
  constructor() {
    super();
    slog.info("HeaderView Initializing");
    this.attachShadow({ mode: "open" });
    this.render();

    // Listen for the custom 'userLoggedIn' event
    document.addEventListener("userLoggedIn", (event: Event) => {
      const customEvent = event as CustomEvent<{ username: string }>;
      const username = customEvent.detail.username;
      this.setUsername(username);
    });
  }

  /**
   * Updates the displayed username in the shadow DOM.
   *
   * This method searches for an element with the class "username-text" within the shadow DOM
   * and updates its text content to the provided username string.
   *
   * @param {string} username - The username to be displayed.
   */
  setUsername(username: string) {
    const usernameText = this.shadowRoot?.querySelector(
      ".username-text",
    ) as HTMLElement;
    if (usernameText) {
      usernameText.textContent = username;
    }
  }

  /**
   * Renders the header at the top of the application.
   */
  private render() {
    if (!this.shadowRoot) return;
    const style = document.createElement("style");
    style.textContent = `
      :host {
        display: block;
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 60px;
        background-color: #302c4c;
        color: #ffffff;
        box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.2);
        z-index: 1000;
        font-family: Arial, sans-serif;
        box-sizing: border-box;
      }

      .header-container {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 20px;
        height: 100%;
      }

      .title {
        font-size: 1.5rem;
        font-weight: bold;
      }

      .right-section {
        display: flex;
        align-items: center;
        gap: 1rem;
      }

      .menu-button {
        font-size: 1rem;
        cursor: pointer;
        padding: 0.5rem 1rem;
        background-color: #ffffff;
        color: #302c4c;
        border: none;
        border-radius: 4px;
        transition: background-color 0.3s;
      }

      .menu-button:hover {
        background-color: #e0e0e0;
      }

      .user-button {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        position: relative;
        background: none;
        border: none;
        color: inherit;
        font-size: 1rem;
      }

      iconify-icon {
        font-size: 2.5rem;
      }

      .logout-button {
        cursor: pointer;
        background-color: #302c4c;
        border: none;
        color: white;
        transition: color 0.3s;
        text-decoration: underline;
      }

      .logout-button:hover {
        color: #f84c4c;
      }
    `;
    this.shadowRoot.appendChild(style);

    // Create header container
    const container = document.createElement("section");
    container.classList.add("header-container");

    // Title element
    const title = document.createElement("section");
    title.classList.add("title");
    title.textContent = "M3ssag1n8";

    const rightSection = document.createElement("section");
    rightSection.classList.add("right-section");

    // User button with dropdown
    const userButton = document.createElement("button");
    userButton.classList.add("user-button");

    const userIcon = document.createElement("iconify-icon");
    userIcon.setAttribute("icon", "mingcute:user-4-fill");
    userIcon.setAttribute("aria-label", "User Profile");
    userButton.appendChild(userIcon);

    const usernameText = document.createElement("section");
    usernameText.classList.add("username-text");
    usernameText.textContent = "User"; // Placeholder
    userButton.appendChild(usernameText);

    // const userDropdown = document.createElement("section");
    // userDropdown.classList.add("user-dropdown");

    const logoutButton = document.createElement("button");
    logoutButton.classList.add("logout-button");
    logoutButton.setAttribute("aria-label", "Log Out Button");
    logoutButton.textContent = "Logout";
    logoutButton.addEventListener("click", () => {
      slog.info("Logout Clicked");
      this.dispatchLogout();
    });

    //userDropdown.appendChild(logoutItem);
    //userButton.appendChild(userDropdown);

    rightSection.appendChild(logoutButton);

    // Toggle dropdown visibility on user button click
    // userButton.addEventListener("click", () => {
    //   userDropdown.classList.toggle("active");
    // });

    rightSection.appendChild(userButton);

    // Workspaces button
    const workspacesButton = document.createElement("button");
    workspacesButton.classList.add("menu-button");
    workspacesButton.textContent = "Workspaces";
    workspacesButton.setAttribute("aria-label", "Workspaces Button");
    workspacesButton.addEventListener("click", () => {
      // Dispatch event to open workspace modal
      this.dispatchEvent(
        new CustomEvent("openWorkspaces", { bubbles: true, composed: true }),
      );
    });

    rightSection.appendChild(workspacesButton);

    container.appendChild(title);
    container.appendChild(rightSection);
    this.shadowRoot.appendChild(container);
  }

  dispatchLogout() {
    this.dispatchEvent(new CustomEvent("LogOut"));
  }
}

// Defining the custom element
customElements.define("header-view", HeaderView);
