import { WorkspaceView } from "../views/WorkspaceView";
import { DatabaseModel } from "../models/DatabaseModel";
import { ChannelController } from "../controllers/ChannelController";
import { ChannelView } from "../views/ChannelView";
import { PollView } from "../views/PollView";
import { PostView } from "../views/PostView";
import { slog } from "../slog";

/**
 * @class WorkspaceController
 * Manages workspace actions, such as opening, creating, and deleting workspaces.
 * It coordinates with WorkspaceView to display the UI and uses the database model
 * to fetch or update workspaces.
 */
export class WorkspaceController {
  /** @property {DatabaseModel} dbModel - Model for handling database-related operations */
  private dbModel: DatabaseModel;

  /** @property {WorkspaceView} workspaceView - View for rendering the workspaces */
  private workspaceView: WorkspaceView;

  /** @property {PollView} pollView - View for rendering the poll creation modal */
  private pollView: PollView;

  /**
   * Creates an instance of WorkspaceController.
   * @param {DatabaseModel} dbModel - The model used to handle database operations
   * @param {WorkspaceView} workspaceView - The view used to see workspaces
   * @param {PollView} pollView - The view used to see the poll creation modal
   */
  constructor(
    dbModel: DatabaseModel,
    workspaceView: WorkspaceView,
    pollView: PollView,
  ) {
    this.dbModel = dbModel;
    this.workspaceView = workspaceView;
    this.pollView = pollView;

    // Listen for the loadWorkspacesRequested event to load workspaces when requested
    this.workspaceView.addEventListener("loadWorkspacesRequested", () => {
      this.loadWorkspaces();
    });
  }

  /**
   * Initializes the ChannelController by setting up event listeners for various
   * workspace-related actions, such as selection, creation, and deletion.
   *
   * - Listens for `tryWorkspaceSelected` to handle workspace selection.
   * - Listens for `deleteWorkspaceClicked` to handle workspace deletion.
   * - Listens for `createWorkspace` to handle workspace creation.
   *
   * @returns {void}
   */
  init(): void {
    // Listen for workspace selection events
    this.workspaceView.addEventListener("tryWorkspaceSelected", (event) => {
      const workspaceId = (event as CustomEvent).detail.workspaceId;
      if (!workspaceId) {
        slog.error("Workspace name is not defined.");
        window.dispatchEvent(
          new CustomEvent("workspaceToastRequested", {
            detail: {
              message: "Workspace name is not defined.",
            },
            bubbles: true,
            composed: true,
          }),
        );
        return;
      }
      slog.info("Workspace selected", ["workspaceId", workspaceId]);
      try {
        this.handleWorkspaceSelection(workspaceId);
      } catch (error) {
        slog.error(
          "Workspace Controller: Error selecting workspace",
          ["workspaceId", workspaceId],
          ["error", error],
        );
        window.dispatchEvent(
          new CustomEvent("errorToastRequested", {
            detail: {
              message:
                "An error occurred while selecting the workspace. Please try again.",
            },
            bubbles: true,
            composed: true,
          }),
        );
      }
    });

    // Listen for workspace deletion
    this.workspaceView.addEventListener("deleteWorkspaceClicked", (event) => {
      const workspaceId = (event as CustomEvent).detail.workspaceId;
      if (!workspaceId) {
        slog.error("Workspace name is not defined.");
        window.dispatchEvent(
          new CustomEvent("workspaceToastRequested", {
            detail: {
              message: "Workspace name is not defined.",
            },
            bubbles: true,
            composed: true,
          }),
        );
        return;
      }
      slog.info("Workspace to be deleted", ["workspaceId", workspaceId]);
      try {
        this.handleWorkspaceDeletion(workspaceId);
      } catch (error) {
        slog.error(
          "WorkspaceController: Error deleting workspace",
          ["workspaceName", workspaceId],
          ["error", error],
        );
      }
    });

    // Listen for workspace creation
    this.workspaceView.addEventListener("createWorkspace", (event) => {
      const workspaceName = (event as CustomEvent).detail.workspaceName;
      if (!workspaceName) {
        slog.error("Workspace name is not defined.");
        window.dispatchEvent(
          new CustomEvent("workspaceToastRequested", {
            detail: {
              message: "Workspace name is not defined.",
            },
            bubbles: true,
            composed: true,
          }),
        );
        return;
      }
      slog.info("Workspace to be created", ["workspaceName", workspaceName]);
      try {
        this.handleWorkspaceCreation(workspaceName);
      } catch (error) {
        slog.error(
          "WorkspaceController: Error creating workspace",
          ["workspaceName", workspaceName],
          ["error", error],
        );
      }
    });
  }

  /**
   * Fetches the workspaces from the database and updates the view.
   */
  async loadWorkspaces(): Promise<void> {
    try {
      slog.info("WorkspaceController: Fetching workspaces");

      const workspaces = await this.dbModel.getWorkspaces();

      const workspacesData = [];

      for (let i = 0; i < workspaces.length; i++) {
        const path = workspaces[i].path;
        const name = path.split("/").pop();
        const info = { id: `${name}`, name: `${name}` };
        workspacesData.push(info);
      }
      this.workspaceView.updateWorkspaces(workspacesData);
    } catch (error) {
      slog.error("WorkspaceController: Error fetching workspaces", [
        "error",
        error,
      ]);
      window.dispatchEvent(
        new CustomEvent("errorToastRequested", {
          detail: {
            message:
              "An error occurred while fetching the workspaces. Please try again.",
          },
          bubbles: true,
          composed: true,
        }),
      );
      // Otherwise, update view with empty array
      this.workspaceView.updateWorkspaces([]);
    }
  }

  /**
   * Handles workspace selection.
   * @param workspaceName - The name of the workspace being created.
   * @returns {Promise<void>} A promise that resolves when the workspace creation is complete.
   */
  async handleWorkspaceCreation(workspaceName: string): Promise<void> {
    const success = await this.dbModel.createWorkspace(workspaceName);
    if (success) {
      this.handleWorkspaceSelection(workspaceName);
    }
  }

  /**
   * Handles workspace deletion.
   * @param workspaceName - The name of the workspace being deleted.
   */
  async handleWorkspaceDeletion(workspaceName: string): Promise<void> {
    const success = await this.dbModel.deleteWorkspace(workspaceName);
    if (success) {
      window.dispatchEvent(new CustomEvent("workspaceDeleted"));
      this.workspaceView.refreshWorkspaces();
    }
  }

  /**
   * Handles workspace selection.
   * @param workspaceName - The name of the selected workspace.
   * @returns {Promise<void>} A promise that resolves when the workspace selection is complete.
   */
  async handleWorkspaceSelection(workspaceName: string): Promise<void> {
    const success = await this.dbModel.exists(workspaceName);
    if (success) {
      this.workspaceView.hideModal();
      const channelView = new ChannelView();
      const postView = new PostView();
      //const pollView = new PollView();
      const channelController = new ChannelController(
        this.dbModel,
        channelView,
        postView,
        this.pollView,
        workspaceName,
      );
      channelView.setWorkspaceName(workspaceName);
      document.body.appendChild(channelView);
      channelController.loadChannels();
      window.dispatchEvent(
        new CustomEvent("workspaceSelected", {
          detail: { workspaceId: workspaceName },
          bubbles: true,
          composed: true,
        }),
      );
    } else {
      window.dispatchEvent(
        new CustomEvent("workspaceToastRequested", {
          detail: {
            message: `Workspace ${workspaceName} does not exist. Please refresh workspaces.`,
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }
}
