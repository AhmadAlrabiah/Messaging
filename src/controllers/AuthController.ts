import { UserModel } from "../models/UserModel";
import { LoginView } from "../views/LoginView";
import { HeaderView } from "../views/HeaderView";
import { slog } from "../slog";

/**
 * @class AuthController
 * Manages user authentication by handling login actions.
 * Uses `UserModel` to authenticate and manage the token and `LoginView` to display
 * the login interface. After a successful login, it hides the login view.
 */
export class AuthController {
  /** @property {UserModel} userModel - Model for handling user-related operations */
  private userModel: UserModel;

  /** @property {LoginView} loginView - View for rendering the login modal and capturing user input */
  private loginView: LoginView;

  /** @property {HeaderView} headerView - View for handling log out */
  private headerView: HeaderView;

  /**
   * Creates an instance of AuthController.
   * @param {UserModel} userModel - The model used to handle user authentication.
   * @param {LoginView} loginView - The view used to capture user input for login.
   * @param {HeaderView} headerView - The view to handle logout
   */
  constructor(
    userModel: UserModel,
    loginView: LoginView,
    headerView: HeaderView,
  ) {
    this.userModel = userModel;
    this.loginView = loginView;
    this.headerView = headerView;
  }

  /**
   * Initializes the login handling process by setting up the login callback.
   * This method binds a handler to the `onLogin` event of the `LoginView`, which triggers
   * the login logic when a user attempts to log in.
   */
  init() {
    this.loginView.onLogin((username: string) => {
      this.handleLogin(username);
    });

    this.headerView.addEventListener("LogOut", () => {
      slog.info("Logging Out");
      try {
        this.userModel.logout();
      } catch (error) {
        slog.error("Auth Controller: Log Out Failed", ["error", error]);
        window.dispatchEvent(
          new CustomEvent("channelToastRequested", {
            detail: {
              message: `Log out failed. Please try again.`,
            },
            bubbles: true,
            composed: true,
          }),
        );
        throw new Error("Failed Log Out");
      }
      window.location.reload();
    });
  }

  /**
   * Handles the login logic, interacting with `UserModel` to authenticate the user.
   * On successful login, it hides the login modal. If login fails, it displays an error message.
   *
   * @private
   * @param {string} username - The username input provided by the user.
   * @returns {Promise<void>} A promise that resolves when login handling is complete.
   */
  private async handleLogin(username: string): Promise<void> {
    try {
      slog.info("AuthController: Attempting to login with username", [
        "username",
        username,
      ]);
      const token = await this.userModel.login(username);
      if (token) {
        slog.info("Login successful");
        // Dispatch the login-success event after successful login
        this.loginView.dispatchEvent(new Event("login-success"));
        // Update the UI on successful login
        this.loginView.hide();
        // // Load workspaces after successful login
      } else {
        this.loginView.showError("Login failed. Please try again.");
      }
    } catch (error) {
      slog.error("Login failed:", ["error", error]);
      this.loginView.showError("An error occurred during login.");
    }
  }
}
