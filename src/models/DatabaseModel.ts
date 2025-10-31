import { fetchEventSource } from "@microsoft/fetch-event-source";
import { slog } from "../slog";
import {
  isArrayAny,
  isPost,
  isChannel,
  isWorkspace,
  isPostCreation,
  isPostsCollectionCreation,
  isChannelCreation,
  isChannelsCollectionCreation,
  isWorkspaceCreation,
  isPatchResult,
  ArrayAny,
  Workspace,
  Channel,
  Post,
  WorkspaceCreation,
  ChannelCreation,
  PostCreation,
  ChannelsCollectionCreation,
  PostsCollectionCreation,
  PatchResult,
} from "../utils/validation";

export type TypeGuard<T> = (data: unknown) => data is T;

/**
 * @class DatabaseModel
 * Handles overall connection to OwlDB.
 * Includes methods to initialize the database and access workspaces.
 */
export class DatabaseModel {
  /** @property {string} baseUrl - The base URL for the database API */
  private baseUrl: string;

  /** @property {string} authUrl - The URL for the authentication API */
  private authUrl: string;

  /** @property {number} DEFAULT_TIMEOUT - Default timeout for fetch requests */
  private DEFAULT_TIMEOUT: number;

  /** @property {string | null} user - The current user */
  private user: string | null = null;

  /** @property {string | null} token - The current user's token */
  private token: string | null = null;

  // Keep track of the current subscription
  private activeSubscription: {
    channelId: string;
    abortController: AbortController;
  } | null = null;

  constructor() {
    this.baseUrl = `${process.env.DATABASE_HOST}${process.env.DATABASE_PATH}`;
    this.authUrl = `${process.env.DATABASE_HOST}${process.env.AUTH_PATH}`;
    this.DEFAULT_TIMEOUT = 5000;
  }

  /**
   * Gets the base url from the .env file.
   * @returns the base url with the database host and path.
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Gets the authorization url from the .env file.
   * @returns the authorization url with the database host and auth path.
   */
  getAuthUrl(): string {
    return this.authUrl;
  }

  /**
   * Wrapper around fetch to return a Promise that resolves to the desired type.
   *
   * Returns null if the response body is empty. Use isT() and isEmpty() to
   * validate.
   *
   * @param url      url to fetch from
   * @param validate TypeGuard that validates the response
   * @param options  fetch options
   * @returns        a Promise that resolves to the unmarshaled JSON response
   * @throws         an error if the fetch fails, there is no response body, or
   *                 the response is not valid JSON
   */
  async typedFetch<T>(
    url: string,
    validate: TypeGuard<T>,
    options?: RequestInit,
    timeoutLength?: number,
  ): Promise<T> {
    const opts = options || {};
    const wait = timeoutLength || this.DEFAULT_TIMEOUT;
    const controller = new AbortController();
    opts.signal = controller.signal;
    const timeout = setTimeout(() => {
      controller.abort();
    }, wait);

    return fetch(url, opts)
      .then((response: Response) => {
        if (!response.ok) {
          slog.error("Fetch failed", ["url", url], ["status", response.status]);
          throw new Error(response.statusText);
        }
        return response.text();
      })
      .then((text: string) => {
        let data: unknown;
        if (text.length !== 0) {
          // Will throw an exception if the response is not valid JSON
          data = JSON.parse(text);
        }
        // Type of unmarshaled response needs to be validated
        if (validate(data)) {
          return data;
        }
        throw new Error(`invalid response: ${text}`);
      })
      .catch((error) => {
        if (error.name === "AbortError") {
          slog.error("Request timed out", ["url", url], ["timeout", wait]);
          throw new Error("Request timed out");
        }
        slog.error("Error during fetch", ["url", url], ["error", error]);
        throw error; // Re-throw other errors
      })
      .finally(() => {
        clearTimeout(timeout); // Remove the timeout
      });
  }

  /**
   * Validates each element of the given array to be desired types
   * @param arr - array of elements
   * @param validate - typeguard to validate
   * @returns a Promise that stores an array of the desired type.
   */
  async arrayTypeValidate<T>(
    arr: ArrayAny,
    validate: TypeGuard<T>,
  ): Promise<Array<T>> {
    const elemPromises: Array<Promise<T>> = arr.map((item) => {
      return new Promise<T>((resolve, reject) => {
        if (validate(item)) {
          resolve(item);
        } else {
          reject(new Error("Invalid item"));
        }
      });
    });

    return Promise.allSettled(elemPromises).then(
      (results: Array<PromiseSettledResult<T>>) => {
        const ansArr: Array<T> = [];
        results.forEach((result) => {
          if (result.status === "fulfilled") {
            ansArr.push(result.value);
          } else if (result.status === "rejected") {
            slog.info(result.reason);
          }
        });
        return ansArr;
      },
    );
  }

  /**
   * Sets the username for the current user.
   * @param user - The username of the logged in user.
   */
  setUser(user: string) {
    this.user = user;
  }

  /**
   * Gets the current user.
   * @returns - The current user.
   */
  getUser(): string {
    if (this.user === null) {
      throw new Error("User is not set");
    }
    return this.user;
  }

  /**
   * Sets the bearer token for the current user.
   * @param token - The Bearer token for the current user.
   */
  setAuthToken(token: string) {
    this.token = token;
  }

  /**
   * Gets the active subscription to the database.
   * @returns an active subscription to the database.
   */
  getActiveSubscription() {
    return this.activeSubscription;
  }

  /**
   * Gets the current bearer token.
   * @returns - The user's bearer token.
   */
  getAuthToken() {
    if (this.token) {
      return this.token;
    }
    slog.error("Not Logged In");
    throw new Error("Not Logged In, Please log in first.");
  }

  /**
   * Fetches workspaces from the database and returns an array of simplified workspace objects.
   *
   * @returns {Promise<Array<Workspace>>} Array of workspace objects
   * @throws {Error} Throws an error if fetching workspaces fails.
   */
  async getWorkspaces(): Promise<Array<Workspace>> {
    try {
      const token = this.getAuthToken();
      const options = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      };
      const arr = await this.typedFetch<ArrayAny>(
        `${this.baseUrl}`,
        isArrayAny,
        options,
      );
      const workspaces = await this.arrayTypeValidate<Workspace>(
        arr,
        isWorkspace,
      );
      return workspaces;
    } catch (error) {
      throw new Error("Failed to fetch workspaces");
    }
  }

  /**
   * Deletes selected workspace.
   * @param {string} workspacePath
   * @returns a Promise to delete or not delete a workspace based on its given path.
   */
  async deleteWorkspace(workspacePath: string): Promise<boolean> {
    if (await this.exists(workspacePath)) {
      try {
        slog.info("DatabaseModel: Deleting workspace", [
          "workspacePath",
          workspacePath,
        ]);
        const token = this.getAuthToken();
        const options = {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        };
        await fetch(`${this.baseUrl}${workspacePath}`, options);
        slog.info("Successfully deleted");
        return true;
      } catch (error) {
        slog.error("DatabaseModel: Error deleting workspace", ["error", error]);
        this.sendErrorToastRequest(
          "An error occurred while deleting the workspace. Please try again.",
        );
        throw new Error("Failed to delete workspace");
      }
    } else {
      window.dispatchEvent(
        new CustomEvent("workspaceToastRequested", {
          detail: { message: `Workspace ${workspacePath} does not exist` },
          bubbles: true,
          composed: true,
        }),
      );
      return false;
    }
  }

  /**
   * Fetches channels in a workspace from the database and returns an array of simplified channel objects.
   * @param parentWorkspace - The parent workspace.
   * @returns {Promise<Array<Channel>>} Array of channel objects.
   * @throws {Error} Throws an error if fetching channels fails.
   */
  async getChannels(parentWorkspace: string): Promise<Array<Channel>> {
    try {
      const token = this.getAuthToken();
      const options = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      };
      const arr = await this.typedFetch<ArrayAny>(
        `${this.baseUrl}${parentWorkspace}/channels/`,
        isArrayAny,
        options,
      );
      const channels = await this.arrayTypeValidate<Workspace>(arr, isChannel);
      return channels;
    } catch (error) {
      throw new Error("Failed to fetch channels");
    }
  }

  /**
   * Creates a new channel in the specified parent workspace.
   * @param channelPath - The path to the channel to be created.
   * @returns a boolean indicating if the creation was successful
   */
  async createChannel(channelPath: string): Promise<boolean> {
    if (!(await this.exists(channelPath))) {
      try {
        slog.info("DatabaseModel: Creating channel", [
          "channelPath",
          channelPath,
        ]);
        const token = this.getAuthToken();
        const payload = {
          name: channelPath.split("/").pop(), // Extract the channel name from the path
        };

        slog.info("Payload:", ["payload", payload]);

        const options = {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        };

        await this.typedFetch<ChannelCreation>(
          `${this.baseUrl}${channelPath}`,
          isChannelCreation,
          options,
        );
        slog.info(`Channel ${payload} created successfully`);

        await this.typedFetch<PostsCollectionCreation>(
          `${this.baseUrl}${channelPath}/posts/`,
          isPostsCollectionCreation,
          options,
        );
        return true;
      } catch (error) {
        this.sendErrorToastRequest(
          "An error occurred while creating the channel. Please try again.",
        );
        throw new Error("Failed to create channel");
      }
    } else {
      return false;
    }
  }

  /**
   * Deletes a channel specified by the channelPath.
   * @param channelPath - The path to the channel to be deleted.
   * @returns a Promise to delete or not delete the channel.
   */
  async deleteChannel(channelPath: string): Promise<boolean> {
    if (await this.exists(channelPath)) {
      try {
        slog.info("DatabaseModel: Deleting channel", [
          "channelPath",
          channelPath,
        ]);
        const token = this.getAuthToken();
        const options = {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        };
        await fetch(`${this.baseUrl}${channelPath}`, options);
        return true;
      } catch (error) {
        this.sendErrorToastRequest(
          "An error occurred while deleting the channel. Please try again.",
        );
        throw new Error("Failed to delete channel");
      }
    } else {
      return false;
    }
  }

  /**
   * Fetches posts from a specified channel within a parent workspace and returns an array of post objects.
   *
   * @param {string} parentWorkspace - The parent workspace ID.
   * @param {string} channelId - ID of the channel to fetch posts from.
   * @returns {Promise<Array<Post>>} Array of posts with `path`, `doc`, and `meta`.
   * @throws {Error} Throws an error if fetching posts fails.
   */
  async getPosts(
    parentWorkspace: string,
    channelId: string,
  ): Promise<Array<Post>> {
    try {
      const token = this.getAuthToken();
      const options = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      };
      const arr = await this.typedFetch<ArrayAny>(
        `${this.baseUrl}${parentWorkspace}/channels/${channelId}/posts/`,
        isArrayAny,
        options,
      );
      const posts = await this.arrayTypeValidate<Post>(arr, isPost);
      return posts;
    } catch (error) {
      throw new Error("Failed to fetch posts");
    }
  }

  /**
   * Fetches a post by its URI.
   * @param postUri - The URI of the post to fetch.
   */
  async getPostById(postUri: string): Promise<Post> {
    try {
      const token = this.getAuthToken();
      const options = {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      };

      const post = await this.typedFetch<Post>(
        `${this.baseUrl}${postUri}`,
        isPost,
        options,
      );
      return post;
    } catch (error) {
      throw new Error("Failed to fetch post metadata");
    }
  }

  /**
   * Creates a new post in the specified channel within a parent workspace.
   *
   * @param {string} postPath - The path to the channel to create the post in.
   * @param {string} content - The content of the post.
   * @returns {Promise<void>}
   * @throws {Error} Throws an error if creating the post fails.
   */
  async createPost(
    postPath: string,
    content: string,
    parent?: string,
  ): Promise<{ uri: string }> {
    try {
      const token = this.getAuthToken();
      // Prepare the request payload
      const payload: any = { msg: content };

      if (parent) {
        // Parent is optional, included if post is a reply
        payload.parent = "/" + parent;
      }

      // Configure the request options      const token = this.getAuthToken();
      const options = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      };

      const response = await this.typedFetch<PostCreation>(
        `${this.baseUrl}${postPath}`,
        isPostCreation,
        options,
      );
      slog.info("Post created successfully");
      return response;
    } catch (error) {
      if (parent) {
        this.sendErrorToastRequest(
          "An error occurred while creating the reply. Please try again.",
        );
        throw new Error("Failed to create reply");
      } else {
        this.sendErrorToastRequest(
          "An error occurred while creating the post. Please try again.",
        );
        throw new Error("Failed to create post");
      }
    }
  }

  /**
   * Creates a poll in the specified channel within a parent workspace.
   *
   * @param postPath - The path to the channel to create the poll in.
   * @param question - The poll question.
   * @param choices - An array of choices for the poll.
   * @returns {Promise<void>}
   * @throws {Error} Throws an error if creating the poll fails.
   */
  async createPoll(
    postPath: string,
    question: string,
    choices: string[],
  ): Promise<void> {
    if (choices.length < 2) {
      throw new Error("Poll must have at least two choices.");
    }

    try {
      const token = this.getAuthToken();
      const p2group07Polls: { [key: string]: string[] } = {};

      // Initialize poll options with empty user lists
      choices.forEach((choice) => {
        p2group07Polls[choice] = [];
      });

      // Prepare extensions object as a string
      const payload = {
        msg: question,
        extensions: {
          p2group07Polls: JSON.stringify(p2group07Polls),
        },
      };

      const optionsConfig = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      };

      await this.typedFetch<PostCreation>(
        `${this.baseUrl}${postPath}`,
        isPostCreation,
        optionsConfig,
      );

      slog.info("Poll created successfully:", ["postPath", postPath]);
    } catch (error) {
      slog.error("Failed to create poll:", ["error", error]);
      this.sendErrorToastRequest(
        "An error occurred while creating the poll. Please try again",
      );
      throw new Error("Failed to create poll");
    }
  }

  /**
   * Creates a workspace with the provided name.
   * @param {string} workspaceName - name of workspace to be created
   */
  async createWorkspace(workspaceName: string): Promise<boolean> {
    if (!(await this.exists(workspaceName))) {
      try {
        slog.info("Database Model: Creating workspace", [
          "workspaceName",
          workspaceName,
        ]);
        const token = this.getAuthToken();
        const options = {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ workspaceName }),
        };
        await this.typedFetch<WorkspaceCreation>(
          `${this.baseUrl}${workspaceName}?mode=nooverwrite`,
          isWorkspaceCreation,
          options,
        );
        slog.info(`Workspace ${workspaceName} created successfully`);
        await this.typedFetch<ChannelsCollectionCreation>(
          `${this.baseUrl}${workspaceName}/channels/`,
          isChannelsCollectionCreation,
          options,
        );
        return true;
      } catch (error) {
        slog.error(
          "Error creating workspace",
          ["workspaceName", workspaceName],
          ["error", error],
        );
        this.sendErrorToastRequest(
          "An error occurred while creating the workspace. Please try again.",
        );
        throw new Error("Failed to create workspace");
      }
    } else {
      window.dispatchEvent(
        new CustomEvent("workspaceToastRequested", {
          detail: {
            message: `Duplicate workspace name ${workspaceName}. Please choose a different name.`,
          },
          bubbles: true,
          composed: true,
        }),
      );
      return false;
    }
  }

  /**
   * Adds a reaction to a post.
   * @param {string} postPath - The path to the post to react to.
   * @param {string} reactionType - The type of reaction to add.
   */
  async addReaction(postPath: string, reactionType: string): Promise<void> {
    try {
      const token = this.getAuthToken();
      const patchOperations = [
        {
          op: "ObjectAdd",
          path: `/reactions`,
          value: {},
        },
        {
          op: "ObjectAdd",
          path: `/reactions/${reactionType}`,
          value: [],
        },
        {
          op: "ArrayAdd",
          path: `/reactions/${reactionType}`,
          value: this.getUser(),
        },
      ];

      slog.info("Adding reaction", ["patchOperations", patchOperations]);

      const options = {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patchOperations),
      };

      await this.typedFetch<PatchResult>(
        `${this.baseUrl}${postPath}`,
        isPatchResult,
        options,
      ).then((response) => {
        slog.info("Backend response after PATCH:", ["response", response]);
      });

      slog.info("Patch result validated successfully");
    } catch (error) {
      slog.error("Failed to add reaction", ["error", error]);
      throw new Error("Failed to add reaction");
    }
  }

  /**
   * Add a user's vote to a poll choice.
   * @param {string} postPath - The path to the post to react to.
   * @param {string} choice - The choice to add the user to.
   */
  async addPollVote(postPath: string, choice: string): Promise<void> {
    try {
      const token = this.getAuthToken();
      const username = this.getUser();

      if (!username) {
        throw new Error("User is not authenticated");
      }

      // Fetch the current post to get the poll data
      const currentPost = await this.getPostById(postPath);
      if (!currentPost || !currentPost.doc || !currentPost.doc.extensions) {
        throw new Error("Poll data not found in post");
      }

      const pollDataRaw = currentPost.doc.extensions.p2group07Polls || "{}";

      // Parse the poll data safely
      let pollData: { [key: string]: string[] };
      try {
        pollData =
          typeof pollDataRaw === "string"
            ? JSON.parse(pollDataRaw)
            : pollDataRaw;
      } catch (error) {
        slog.error("Failed to parse poll data", ["pollDataRaw", pollDataRaw]);
        throw new Error("Invalid poll data format");
      }

      const currentVotes = pollData[choice] || [];

      // Ensure currentVotes is an array
      if (!Array.isArray(currentVotes)) {
        slog.warn("Current votes is not an array, resetting to empty array");
        pollData[choice] = [];
      }

      // Add user to the selected choice if not already voted
      if (!currentVotes.includes(username)) {
        currentVotes.push(username);
        pollData[choice] = currentVotes;

        // Prepare the patch operation
        const patchOperations = [
          {
            op: "ObjectAdd",
            path: "/extensions/p2group07Polls",
            value: JSON.stringify(pollData),
          },
        ];

        slog.info("Updating poll with new vote", [
          "patchOperations",
          patchOperations,
        ]);

        const options = {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(patchOperations),
        };

        // Perform the patch operation
        await this.typedFetch<PatchResult>(
          `${this.baseUrl}${postPath}`,
          isPatchResult,
          options,
        );

        slog.info("Vote added successfully");
      } else {
        slog.info("User has already voted for this choice", [
          "username",
          username,
        ]);
      }
    } catch (error) {
      slog.error("Failed to add user to poll", ["error", error]);
      this.sendErrorToastRequest(
        "An error occurred while voting on the poll. Please try again",
      );
      throw new Error("Failed to add user to poll");
    }
  }

  /**
   * Removes a reaction from a post.
   * @param {string} postPath - The path to the post to unreact to.
   * @param {string} reactionType - The type of reaction to remove.
   */
  async removeReaction(postPath: string, reactionType: string): Promise<void> {
    try {
      const token = this.getAuthToken();
      const patchOperations = [
        {
          op: "ArrayRemove",
          path: `/reactions/${reactionType}`,
          value: this.getUser(),
        },
      ];

      slog.info("Removing reaction", ["patchOperations", patchOperations]);

      const options = {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patchOperations),
      };

      await this.typedFetch<PatchResult>(
        `${this.baseUrl}${postPath}`,
        isPatchResult,
        options,
      );

      slog.info("Patch result validated successfully");
    } catch (error) {
      slog.error("Failed to remove reaction", ["error", error]);
      throw new Error("Failed to remove reaction");
    }
  }

  /**
   * Checks for the existence of the provided endpoint.
   * @param endpoint - The final element in a string path.
   */
  async exists(endpoint: string): Promise<boolean> {
    const token = this.getAuthToken();
    const options = {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    };
    const response = await fetch(`${this.baseUrl}${endpoint}`, options);
    slog.info(`response: ${response}`);
    if (response.status === 200) {
      slog.info("Exists");
      return true;
    }
    slog.info("Does not exist");
    return false;
  }

  /**
   * Subscribes to SSE for a given channel and triggers callbacks on updates.
   * @param workspaceId - The parent workspace ID.
   * @param channelId - The channel ID to subscribe to.
   * @param onUpdate - Callback for handling updates from SSE.
   */
  async subscribeToChannel(
    workspaceId: string,
    channelId: string,
    onUpdate: (payload: any) => void,
  ): Promise<void> {
    const endpoint = `${this.baseUrl}${workspaceId}/channels/${channelId}/posts/?mode=subscribe`;

    // Cancel the existing subscription if there is one
    if (this.activeSubscription) {
      const { channelId: activeChannelId, abortController } =
        this.activeSubscription;
      slog.info("Cancelling existing subscription", [
        "channelId",
        activeChannelId,
      ]);
      // Cancel current subscription
      abortController.abort();
      this.activeSubscription = null;
    }

    const abortController = new AbortController();

    // Set the new active subscription
    this.activeSubscription = {
      channelId,
      abortController,
    };

    try {
      const token = this.getAuthToken();
      await fetchEventSource(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
          accept: "application/json",
        },
        signal: abortController.signal,
        async onopen(response) {
          if (!response.ok) {
            throw new Error(`Failed to subscribe. Status: ${response.status}`);
          }
        },
        onmessage(event) {
          try {
            if (!event.data || !event.data.trim()) {
              slog.info("Data: ", ["data", event.data]);
              throw new Error("Empty or undefined event data");
            }
            const data = JSON.parse(event.data);

            if (!isPost(data)) {
              throw new Error("Event data is not a valid post");
            }

            // Parse the event data
            const payload = {
              // Extract post ID
              id: data.path.split("/").pop(),
              content: data.doc.msg,
              author: data.meta.createdBy,
              createdAt: data.meta.createdAt,
              reactions: data.doc.reactions || {},
              extensions: data.doc.extensions || {},
              // Extract parent ID for replies
              parent: data.doc.parent ? data.doc.parent.split("/").pop() : null,
            };

            onUpdate(payload);
          } catch (error) {
            slog.error("Error processing SSE message:", ["error", error]);
          }
        },
        onclose() {
          slog.info("SSE subscription closed.");
        },
        onerror(error) {
          slog.error("SSE subscription error:", ["error", error]);
        },
      });
    } catch (error) {
      slog.error("Failed to establish SSE connection:", ["error", error]);
    }
  }

  sendErrorToastRequest(msg: string) {
    window.dispatchEvent(
      new CustomEvent("errorToastRequested", {
        detail: {
          message: `${msg}`,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }
}
