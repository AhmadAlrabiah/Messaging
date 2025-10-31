import { slog } from "../slog";
import { isAuthData, AuthData } from "../utils/validation";
import { DatabaseModel } from "./DatabaseModel";

/**
 * @class UserModel
 * Manages user authentication and session handling.
 * Contains methods to authenticate a user by interacting with the backend API and
 * manages session tokens by utilizing the `DatabaseModel`.
 */
export class UserModel {
  /** @property {DatabaseModel} db - Model for interacting with the database and handling tokens */
  private db: DatabaseModel;

  /**
   * Creates an instance of UserModel.
   * @param {DatabaseModel} db - The database model used to handle token storage and API requests.
   */
  constructor(db: DatabaseModel) {
    this.db = db;
  }

  /**
   * Authenticates the user by sending a login request to the backend.
   * If successful, the session token is stored using `DatabaseModel`.
   *
   * @param {string} username - The username provided by the user for authentication.
   * @returns {Promise<AuthData | null>} A promise that resolves to the session token if login is successful,
   * or `null` if authentication fails.
   */
  async login(username: string): Promise<AuthData | null> {
    try {
      const authUrl = this.db.getAuthUrl();
      slog.info("UserModel: Attempting to login with username", [
        "username",
        username,
      ]);

      const response: AuthData = await this.db.typedFetch<AuthData>(
        authUrl,
        isAuthData,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username }),
        },
      );
      slog.info("UserModel: Login response", ["response", response]);

      // Check if the response is okay; otherwise, throw an error
      // if (!response.ok) {
      //   throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      // }

      // const data = await response.json();

      // Store the token if it exists in the response
      if (response.token) {
        this.db.setAuthToken(response.token);
        this.db.setUser(username);
        slog.info("UserModel: Successfully logged in", ["username", username]);
        return response;
      }
      slog.warn("UserModel: Login response did not include a token");
      return null;
    } catch (error) {
      slog.error("UserModel: Error during login", ["error", error]);
      return null;
    }
  }

  /**
   * Sends a log out request to the backend.
   */
  async logout(): Promise<void> {
    try {
      const token = this.db.getAuthToken();
      const authUrl = this.db.getAuthUrl();
      const response = await fetch(authUrl, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status !== 204) {
        slog.error("Expected status 204, Received:", [
          "status code",
          `${response.status}`,
        ]);
        throw new Error(
          `Expected status 204, Received ${response.status}: ${response.text}`,
        );
      }
      slog.info("Successfully logged out");
    } catch (error) {
      slog.error("UserModel: Error Logging Out", ["error", error]);
      window.dispatchEvent(
        new CustomEvent("errorToastRequested", {
          detail: {
            message: `An error occurred while logging out. Please try again`,
          },
          bubbles: true,
          composed: true,
        }),
      );
      throw new Error("Failed log out");
    }
  }
}
