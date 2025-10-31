import { AuthController } from "./controllers/AuthController";
import { DatabaseModel } from "./models/DatabaseModel";
import { UserModel } from "./models/UserModel";
import { LoginView } from "./views/LoginView";
import { WorkspaceView } from "./views/WorkspaceView";
import { PollView } from "./views/PollView";
import { WorkspaceController } from "./controllers/WorkspaceController";
import { HeaderView } from "./views/HeaderView";
import { slog } from "./slog";
import { ErrorToastView } from "./views/ErrorToastView";

/**
 * Declare names and types of environment variables.
 */
declare const process: {
  env: {
    DATABASE_HOST: string;
    DATABASE_PATH: string;
    AUTH_PATH: string;
  };
};

/**
 * Inital entry to point of the application.
 */
async function main(): Promise<void> {
  slog.info("Using database", [
    "database",
    `${process.env.DATABASE_HOST}${process.env.DATABASE_PATH}`,
  ]);

  // Initialize database model
  const dbModel = new DatabaseModel();
  // Initialize user model
  const userModel = new UserModel(dbModel);

  // Initialize views
  const loginView = new LoginView();
  const workspaceView = new WorkspaceView();
  const headerView = new HeaderView();
  const pollView = new PollView();
  const errToastView = new ErrorToastView();

  // Append the login view to the body
  document.body.appendChild(loginView);
  document.body.appendChild(headerView);
  document.body.appendChild(workspaceView);
  document.body.appendChild(pollView);
  document.body.appendChild(errToastView);

  // Initialize controllers
  const workspaceController = new WorkspaceController(
    dbModel,
    workspaceView,
    pollView,
  );
  workspaceController.init();
  const authController = new AuthController(userModel, loginView, headerView);
  authController.init();

  slog.info("Application initialized");
}

/* Register event handler to run after the page is fully loaded. */
document.addEventListener("DOMContentLoaded", () => {
  main();
});
