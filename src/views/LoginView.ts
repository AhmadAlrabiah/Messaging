import { slog } from "../slog";

/**
 * @class LoginView
 * Custom element that renders a login modal for user authentication.
 * This class handles user input (username), displays login errors, and allows for callback-based login handling.
 */
export class LoginView extends HTMLElement {
  /** @property {HTMLFormElement} loginForm - The form element used for capturing login input */
  private loginForm: HTMLFormElement;

  /** @property {HTMLInputElement} usernameInput - Input field where the user enters their username */
  private usernameInput: HTMLInputElement;

  /** @property {HTMLElement} errorElement - Element used to display error messages */
  private errorElement: HTMLElement;

  /** @property {(username: string) => void} _callback - Callback function to handle login events */
  private _callback?: (username: string) => void;

  /**
   * Creates an intsance of LoginView, initializes the modal's shadow DOM, and sets up references for form elements.
   */
  constructor() {
    super();
    slog.info("LoginView Initializing");
    const shadow = this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        /* Modal Background */
        .modal {
          display: flex;
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          justify-content: center;
          align-items: center;
          background: rgba(0, 0, 0, 0.5);
          backdrop-filter: blur(5px);
          z-index: 1001;
          opacity: 0;
          animation: fadeIn 0.3s forwards;
        }

        /* Modal Content */
        .modal-content {
          background-color: #ffffff;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0px 4px 15px rgba(0, 0, 0, 0.2);
          width: 320px;
          text-align: center;
          transform: scale(0.9);
          animation: popIn 0.3s forwards;
        }

        .modal-content label {
          text-align: left;
          margin-left: 0.5rem;
          display: block; 
        }

        /* Input Field */
        input[type="text"] {
          width: 100%;
          padding: 0.8rem;
          margin-top: 1rem;
          border: 1px solid #ddd;
          border-radius: 8px;
          font-size: 1rem;
          box-sizing: border-box;
          transition: border-color 0.3s;
        }

        input[type="text"]:focus {
          border-color: #302c4c;
          outline: none;
        }

        /* Submit Button */
        button[type="submit"] {
          width: 100%;
          padding: 0.8rem;
          margin-top: 1rem;
          background-color: #302c4c;
          color: #ffffff;
          border: none;
          border-radius: 8px;
          font-size: 1rem;
          cursor: pointer;
          transition: background-color 0.3s;
        }

        button[type="submit"]:hover {
          background-color: #544e7a;
        }

        /* Error Message */
        .error {
          color: #e74c3c;
          font-size: 0.9rem;
          margin-top: 0.5rem;
        }

        /* Animations */
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes popIn {
          from { transform: scale(0.9); }
          to { transform: scale(1); }
        }
      </style>

      <section class="modal">
        <section class="modal-content">
          <h2 style="margin: 0 0 1rem;">Login</h2>
          <form id="loginForm">
            <label for="username">Username:</label>
            <input type="text" id="username" placeholder="Enter your username" required />
            <button type="submit" aria-label="Log In Button">Login</button>
            <p id="loginError" class="error"></p>
          </form>
        </section>
      </section>
    `;

    // have callback on be in onlogin

    this.loginForm = shadow.getElementById("loginForm") as HTMLFormElement;
    this.usernameInput = shadow.getElementById("username") as HTMLInputElement;
    this.errorElement = shadow.getElementById("loginError") as HTMLElement;

    this.loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const username = this.usernameInput.value;
      // log callback
      slog.info("callback function is: ", ["callback", this._callback]);
      if (this._callback) {
        slog.info("LoginView: Callback called with username", [
          "username",
          username,
        ]);
        this._callback(username);

        // Dispatch the custom userLoggedIn event with the username as the detail
        const event = new CustomEvent("userLoggedIn", {
          detail: { username },
          bubbles: true,
          composed: true,
        });
        this.dispatchEvent(event);
      }
    });
  }

  /**
   * Sets the callback to handle the login event.
   * When the form is submitted, it calls the provided callback with the username.
   *
   * @param {(username: string) => void} callback - Function to be called when login is submitted,
   * with the username passed as a parameter.
   */
  onLogin(callback: (username: string) => void): void {
    this._callback = callback; // Store the callback to be used in the submit handler
  }

  /**
   * Displays an error message in the modal.
   *
   * @param {string} message - The error message to be displayed to the user.
   */
  showError(message: string): void {
    this.errorElement.innerText = message;
  }

  /**
   * Hides the login modal by setting its display property to "none".
   * Used to hide the modal after a successful login.
   */
  hide(): void {
    (this.shadowRoot?.querySelector(".modal") as HTMLElement).style.display =
      "none";
  }
}

// Define the custom element, registering <login-modal> with the DOM
customElements.define("login-modal", LoginView);
