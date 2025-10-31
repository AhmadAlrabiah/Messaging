import { DatabaseModel } from "../models/DatabaseModel";
import { ChannelView } from "../views/ChannelView";
import { PostView } from "../views/PostView";
import { PollView } from "../views/PollView";
import { slog } from "../slog";

/**
 * @class ChannelController
 * Manages channel actions, such as opening, creating, and deleting channels.
 * It coordinates with ChannelView to display the UI and uses the database model
 * to fetch or update channels.
 */
export class ChannelController {
  /** @property {DatabaseModel} dbModel - Model for handling database-related operations */
  private dbModel: DatabaseModel;

  /** @property {ChannelView} channelView - View for rendering the channels */
  private channelView: ChannelView;

  /** @property {PostView} postView - View for rendering the posts */
  private postView: PostView;

  /** @property {PollView} pollView - View for rendering the poll creation modal */
  private pollView: PollView;

  /** @property {string} parentWorkspace - The parent workspace of the channel */
  private parentWorkspace: string;

  /** @property {Array<{ reply: any, parentId: string }>} replyQueue - Queue for replies */
  private replyQueue: Array<{
    reply: any;
    parentId: string;
  }> = [];

  /**
   * Creates an instance of ChannelController.
   * @param {DatabaseModel} dbModel - The model used to handle channels
   * @param {ChannelView} channelView - The view used to see channels
   * @param {PostView} postView - The view used to see posts
   * @param {PollView} pollView - The view used to see poll creation modal
   * @param parentWorkspace - The name of the parent workspace
   */
  constructor(
    dbModel: DatabaseModel,
    channelView: ChannelView,
    postView: PostView,
    pollView: PollView,
    parentWorkspace: string,
  ) {
    this.dbModel = dbModel;
    this.channelView = channelView;
    this.postView = postView;
    this.pollView = pollView;
    this.parentWorkspace = parentWorkspace;
    this.replyQueue = [];

    slog.info("ChannelController: Initializing");

    // Add an event listener for the "openPollCreation" event
    this.pollView.addEventListener("openPollCreation", () => {
      slog.info("Poll creation event received.");
      this.pollView.showPollModal();
    });

    // Listen for the loadChannelsRequested event to load channels when requested
    this.channelView.addEventListener("loadChannelsRequested", () => {
      slog.info("Load channels requested.");
      this.loadChannels();
    });

    // Listen for channel selection events
    this.channelView.addEventListener("tryChannelSelected", (event) => {
      const channelId = (event as CustomEvent).detail.channelId;
      if (!channelId) {
        slog.error("Channel name is undefined.");
        window.dispatchEvent(
          new CustomEvent("channelToastRequested", {
            detail: {
              message: "Channel name is undefined.",
            },
            bubbles: true,
            composed: true,
          }),
        );
        return;
      }

      slog.info("Channel selected", ["channelId", channelId]);
      try {
        this.handleSelectChannel(channelId, postView);
      } catch (error) {
        slog.error(
          "ChannelController: Error selecting channel",
          ["channelId", channelId],
          ["error", error],
        );
        this.sendErrorToastRequest(
          "An error occurred while selecting the channel. Please try again.",
        );
      }
    });

    this.channelView.addEventListener("deleteChannel", (event) => {
      const customEvent = event as CustomEvent<{ channelName: string }>;
      const { channelName } = customEvent.detail;
      slog.info("event listener added for deleteChannel");

      if (!channelName) {
        slog.error("Channel name is undefined.");
        window.dispatchEvent(
          new CustomEvent("channelToastRequested", {
            detail: {
              message: "Channel name is undefined.",
            },
            bubbles: true,
            composed: true,
          }),
        );
        return;
      }

      try {
        // Handle the logic for creating a channel
        this.handleDeleteChannel(channelName);
      } catch (error) {
        slog.error("Error deleting channel:", ["error", error]);
      }
    });

    this.channelView.addEventListener("createChannel", (event) => {
      const customEvent = event as CustomEvent<{ channelName: string }>;
      const { channelName } = customEvent.detail;
      slog.info("event listener added for createChannel");

      try {
        // Handle the logic for creating a channel
        this.handleCreateChannel(channelName);
      } catch (error) {
        slog.error("Error creating channel:", ["error", error]);
      }
    });

    this.postView.setOnPostSubmit((content: string) => {
      this.handleCreatePost(content);
    });

    // Listen for reactions
    this.postView.addEventListener("reactToPost", (event) => {
      const { postId, reactionType, users } = (event as CustomEvent).detail;
      this.handleReactToPost(postId, reactionType, users);
    });

    // Listen for reply events from PostView
    this.postView.addEventListener("replyToPost", (event) => {
      const { parentId, content } = (event as CustomEvent).detail;
      this.handleCreateReply(parentId, content);
    });

    // Listen for poll creation
    this.pollView.addEventListener("createPoll", (event) => {
      const { question, choices } = (event as CustomEvent).detail;
      this.handleCreatePoll(question, choices);
    });

    // Listen for poll votes
    this.postView.addEventListener("voteOnPoll", (event) => {
      const { postId, selectedAnswer } = (event as CustomEvent).detail;
      this.handleVoteOnPoll(postId, selectedAnswer);
    });
  }

  /**
   * Handles channel selection.
   *
   * @param channelName - The name of the channel to select.
   * @param postView - The view used to see posts.
   */
  async handleSelectChannel(channelName: string, postView: PostView) {
    const success = await this.dbModel.exists(
      `${this.parentWorkspace}/channels/${channelName}`,
    );
    if (success) {
      this.loadPosts(channelName);
      this.subscribeToChannelUpdates(channelName);
      document.body.appendChild(postView);
    } else {
      window.dispatchEvent(
        new CustomEvent("channelToastRequested", {
          detail: {
            message: `Channel ${channelName} does not exist. Please refresh channels.`,
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /**
   * Subscribes to updates for the given channel.
   * @param channelId - ID of the channel.
   */
  async subscribeToChannelUpdates(channelId: string) {
    try {
      const activeSubscription = this.dbModel.getActiveSubscription();
      if (activeSubscription && activeSubscription.channelId === channelId) {
        // avoid resubscribing to the same channel
        slog.info("Already subscribed to this channel:", [
          "channelId",
          channelId,
        ]);
        return;
      }
      await this.dbModel.subscribeToChannel(
        this.parentWorkspace,
        channelId,
        (payload) => {
          slog.info("Channel update received", ["payload", payload]);

          // If post is a poll, parse the poll's extension details
          let extensions = payload.extensions;
          if (payload.extensions.p2group07Polls) {
            extensions = {
              p2group07Polls: JSON.parse(payload.extensions.p2group07Polls),
            };
          }

          const newPost = {
            id: payload.id,
            content: payload.content,
            author: payload.author,
            createdAt: payload.createdAt,
            extensions: extensions,
            reactions: payload.reactions,
            replies: [],
          };

          // Check if the post already exists in the DOM
          const existingPost = this.postView.getPostById(payload.id);

          if (!existingPost) {
            // If it's a reply but the parent isn't available, queue it
            if (payload.parent) {
              const parentExists = this.postView.getPostById(payload.parent);
              if (!parentExists) {
                slog.info("Parent post not found, adding reply to queue", [
                  "postId",
                  payload.id,
                ]);
                this.addReplyToQueue(newPost, payload.parent);
                return;
              }
              // Add reply directly if parent exists
              slog.info("Channel Controller: adding reply to parent post", [
                "postId",
                payload.id,
              ]);
              this.postView.addReply(payload.parent, newPost);
            } else {
              // Handle as a top-level post
              this.postView.addPost(newPost);
            }
          } else {
            slog.info("Post already exists in the DOM", ["postId", payload.id]);
            // If the post exists, update its reactions
            this.postView.updateReaction(payload.id, payload.reactions);
          }

          // Process the queue to check for any replies waiting for this post as a parent
          this.processReplyQueue(payload.id);
        },
      );
    } catch (error) {
      slog.error("Error subscribing to channel updates", ["error", error]);
      this.sendErrorToastRequest(
        "An error occurred while subscribing to channel updates. Please try again",
      );
    }
  }

  /**
   * Adds a reply to the queue when its parent post is missing.
   * @param reply - The reply to queue.
   * @param parentId - The ID of the parent post.
   */
  private addReplyToQueue(reply: any, parentId: string): void {
    slog.info(
      "Adding reply to queue",
      ["reply", reply],
      ["parentId", parentId],
    );
    this.replyQueue.push({ reply, parentId });
  }

  /**
   * Processes the reply queue to check if any replies can be added now.
   * @param postId - The ID of the newly arrived post.
   */
  private processReplyQueue(postId: string): void {
    slog.info("Processing reply queue for postId:", ["postId", postId]);

    // Filter out replies whose parent has arrived
    const remainingQueue: Array<{ reply: any; parentId: string }> = [];
    this.replyQueue.forEach(({ reply, parentId }) => {
      if (parentId === postId) {
        slog.info(
          "Adding queued reply to parent post",
          ["reply", reply],
          ["parentId", parentId],
        );
        this.postView.addReply(parentId, reply);
      } else {
        // Keep replies in the queue if their parent hasn't arrived yet
        remainingQueue.push({ reply, parentId });
      }
    });

    // Update the queue with remaining replies
    this.replyQueue = remainingQueue;
    slog.info("Reply queue processed. Remaining items:", [
      "remainingQueue",
      this.replyQueue,
    ]);
  }

  /**
   * Handles creating a new channel by calling the DatabaseModel
   * and refreshing the channel list.
   *
   * @param channelName - The name of the channel to create.
   * @returns {Promise<void>} A promise that resolves when the channel is created.
   */
  async handleCreateChannel(channelName: string): Promise<void> {
    // Call the backend via DatabaseModel to create the channel
    slog.info("calling owldb");
    const success = await this.dbModel.createChannel(
      `${this.parentWorkspace}/channels/${channelName}`,
    );
    if (success) {
      this.channelView.refreshChannels();
    } else {
      window.dispatchEvent(
        new CustomEvent("channelToastRequested", {
          detail: {
            message: `Duplicate channel name ${channelName}. Please choose a different name.`,
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /**
   * Handles creating a new channel by calling the DatabaseModel
   * and refreshing the channel list.
   *
   * @param channelName - The name of the channel to delete.
   * @returns {Promise<void>} A promise that resolves when the channel is deleted.
   */
  async handleDeleteChannel(channelName: string): Promise<void> {
    // Call the backend via DatabaseModel to delete the channel
    slog.info("calling owldb");
    const success = await this.dbModel.deleteChannel(
      `${this.parentWorkspace}/channels/${channelName}`,
    );
    if (success) {
      if (channelName === this.channelView.getCurrentChannel()) {
        window.dispatchEvent(new CustomEvent("currentChannelDeleted"));
      }
      this.channelView.refreshChannels();
    } else {
      window.dispatchEvent(
        new CustomEvent("channelToastRequested", {
          detail: {
            message: `Channel ${channelName} does not exist. Please refresh channels.`,
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /**
   * Fetches the channels from the database and updates the view.
   *
   * @returns {Promise<void>} A promise that resolves when the channels are loaded.
   */
  async loadChannels(): Promise<void> {
    try {
      slog.info("ChannelController: Fetching channels");
      const channels = await this.dbModel.getChannels(this.parentWorkspace);
      const channelsData = [];
      for (let i = 0; i < channels.length; i++) {
        const path = channels[i].path;
        const name = path.split("/").pop();
        const info = { id: `${name}`, name: `${name}` };
        channelsData.push(info);
      }
      this.channelView.updateChannels(channelsData);
    } catch (error) {
      slog.error("ChannelController: Error fetching channels", [
        "error",
        error,
      ]);
      this.sendErrorToastRequest(
        "An error occurred while fetching the channels. Please try again.",
      );
      // Otherwise, update view with empty array
      this.channelView.updateChannels([]);
    }
  }

  /**
   * Handles creating a new post by calling the DatabaseModel.
   * @param content - The content of the post.
   * @param parentPostPath - The path of the parent post.
   * @returns {Promise<void>} A promise that resolves when the post is created.
   */
  async handleCreatePost(
    content: string,
    parentPostPath?: string,
  ): Promise<void> {
    const channel = this.channelView.getCurrentChannel();
    const basePath = `${this.parentWorkspace}/channels/${channel}/posts/`;

    try {
      const postPath = parentPostPath || basePath;
      slog.info("ChannelController: Creating post", ["content", content]);

      // Call createPost and get the response
      const response = await this.dbModel.createPost(postPath, content);
      const postUri = response.uri.split("/").slice(3).join("/");

      // Extract post ID from URI
      const postId = postUri.split("/").pop();
      if (!postId) {
        this.sendErrorToastRequest(
          "Post ID cannot be extracted. Please try again to proceed.",
        );
        throw new Error("Post ID could not be extracted.");
      }

      // Fetch the newly created post metadata
      const postMetadata = await this.dbModel.getPostById(postUri);
      slog.info("Fetched post metadata:", ["postMetadata", postMetadata]);

      // Make srue `id` is present and is a string
      const id = postMetadata.path.split("/").pop();
      if (!id) {
        this.sendErrorToastRequest(
          "Post ID is missing in metadata. Please try again to proceed.",
        );
        throw new Error("Post ID is missing in metadata.");
      }

      // Add the new post directly to the PostView
      const newPost = {
        id,
        content: postMetadata.doc.msg,
        author: postMetadata.meta.createdBy,
        createdAt: postMetadata.meta.createdAt,
        reactions: postMetadata.doc.reactions || {},
        replies: [],
      };
      this.postView.addPost(newPost);
    } catch (error) {
      slog.error("ChannelController: Error creating post", ["error", error]);
    }
  }

  /**
   * Handles creating a new poll by calling the DatabaseModel.
   * @param question
   * @param answers
   */
  private async handleCreatePoll(question: string, choices: string[]) {
    const channelId = this.channelView.getCurrentChannel();
    const postPath = `${this.parentWorkspace}/channels/${channelId}/posts/`;
    try {
      slog.info("ChannelController: Creating poll", ["question", question]);
      await this.dbModel.createPoll(postPath, question, choices);
    } catch (error) {
      slog.error("Failed to create poll", ["error", error]);
    }
  }

  /**
   * Handles creating a new reply by calling the DatabaseModel.
   * @param parent - The ID of the parent post.
   * @param content - The content of the reply.
   * @returns {Promise<void>} A promise that resolves when the reply is created.
   */
  async handleCreateReply(parent: string, content: string): Promise<void> {
    const channel = this.channelView.getCurrentChannel();
    const postPath = `${this.parentWorkspace}/channels/${channel}/posts/`;
    const parentPostPath = `${postPath}${parent}`;

    try {
      slog.info("ChannelController: Creating reply", ["content", content]);

      // Call createPost and get the response
      const response = await this.dbModel.createPost(
        postPath,
        content,
        parentPostPath,
      );
      const replyUri = response.uri.split("/").slice(3).join("/");

      // Extract reply ID from URI
      const replyId = replyUri.split("/").pop();
      if (!replyId) {
        this.sendErrorToastRequest(
          "Reply ID cannot be extracted. Please try again to proceed.",
        );
        throw new Error("Reply ID could not be extracted.");
      }

      // Fetch the newly created reply metadata
      const replyMetadata = await this.dbModel.getPostById(replyUri);
      slog.info("Fetched reply metadata:", ["replyMetadata", replyMetadata]);

      // Ensure the `id` is present and is a string
      const id = replyMetadata.path.split("/").pop();
      if (!id) {
        this.sendErrorToastRequest(
          "Reply ID is missing in metadata. Please try again.",
        );
        throw new Error("Reply ID is missing in metadata.");
      }

      // Construct the new reply object
      const newReply = {
        id,
        content: replyMetadata.doc.msg,
        author: replyMetadata.meta.createdBy,
        createdAt: replyMetadata.meta.createdAt,
        reactions: replyMetadata.doc.reactions || {},
        replies: [],
      };

      // Add the reply to its parent post directly
      this.postView.addReply(parent, newReply);
    } catch (error) {
      slog.error("ChannelController: Error creating reply", ["error", error]);
    }
  }

  /**
   * Handles reacting to a post by calling the DatabaseModel.
   * @param {string} postId - The ID of the post to react to.
   * @param {string} reactionType - The type of reaction to add or remove.
   * @param {string[]} users - The list of users who have reacted to the post.
   * @returns {Promise<void>} A promise that resolves when the reaction is processed.
   */
  async handleReactToPost(
    postId: string,
    reactionType: string,
    users: string[],
  ): Promise<void> {
    try {
      const channel = this.channelView.getCurrentChannel();
      if (!channel) {
        slog.error("No channel selected");
        this.sendErrorToastRequest(
          "No channel is selected to react to post. Please select a channel.",
        );
        return;
      }

      const postPath = `${this.parentWorkspace}/channels/${channel}/posts/${postId}`;

      const username = this.dbModel.getUser(); // Fetch the username from DatabaseModel
      if (!username) {
        slog.error("User is not authenticated");
        this.sendErrorToastRequest(
          "User is not authenticated. Please authenticate and try again",
        );
        return;
      }

      // Check if the current user is already in the array
      const userAlreadyReacted = users.includes(username);

      if (userAlreadyReacted) {
        slog.info("User already reacted, removing reaction", [
          "reactionType",
          reactionType,
        ]);
        await this.dbModel.removeReaction(postPath, reactionType);
      } else {
        slog.info("User has not reacted, adding reaction", [
          "reactionType",
          reactionType,
        ]);
        await this.dbModel.addReaction(postPath, reactionType);
      }

      // Fetch the updated reactions from the server
      slog.info("Fetching updated reactions for post", ["postId", postId]);
      const updatedPost = await this.dbModel.getPostById(postPath);

      if (!updatedPost || !updatedPost.doc) {
        slog.error("Failed to fetch updated post data", ["postId", postId]);
        this.sendErrorToastRequest(
          "An error occurred while fetching updated post data. Please try again",
        );
        return;
      }

      // Extract updated reactions and update the UI
      const updatedReactions = updatedPost.doc.reactions || {};
      slog.info("Updating reactions in the UI", [
        "updatedReactions",
        updatedReactions,
      ]);
      this.postView.updateReaction(postId, updatedReactions);
    } catch (error) {
      slog.error("Error handling reaction to post", ["error", error]);
      window.dispatchEvent(
        new CustomEvent("channelToastRequested", {
          detail: {
            message: "Failed to process reaction. Please try again.",
          },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  /**
   * Handles voting on a poll by calling the DatabaseModel.
   * @param pollId - The ID of the poll to vote on.
   * @param choice - The choice selected by the user.
   * @returns {Promise<void>} A promise that resolves when the vote is processed.
   */
  private async handleVoteOnPoll(
    pollId: string,
    choice: string,
  ): Promise<void> {
    try {
      const channelId = this.channelView.getCurrentChannel();
      const pollPath = `${this.parentWorkspace}/channels/${channelId}/posts/${pollId}`;
      slog.info("Channel Controller: chose poll choice", ["choice", choice]);
      await this.dbModel.addPollVote(pollPath, choice);

      slog.info("Fetching updated polls for post", ["postId", pollId]);
      const updatedPost = await this.dbModel.getPostById(pollPath);

      if (!updatedPost || !updatedPost.doc) {
        slog.error("Failed to fetch updated post data", ["postId", pollId]);
        return;
      }

      // Extract updated votes and update the UI
      const updatedVotes = updatedPost.doc.extensions?.p2group07Polls || {};
      slog.info("Updating votes in the UI", ["updatedVotes", updatedVotes]);
      this.postView.updatePollVote(pollId, updatedVotes);
    } catch (error) {
      slog.error("Failed to vote on poll", ["error", error]);
    }
  }

  /**
   * Loads posts for the selected channel.
   * @param channelId - The ID of the channel for which to load posts.
   * @returns {Promise<void>} A promise that resolves when the posts are loaded.
   */
  async loadPosts(channelId: string): Promise<void> {
    try {
      this.postView.showPosts();
      slog.info("ChannelController: Fetching posts for channel", [
        "channelId",
        channelId,
      ]);
      const rawPosts = await this.dbModel.getPosts(
        this.parentWorkspace,
        channelId,
      );

      // Temporary storage for all posts by their ID
      const postsById: {
        [id: string]: {
          id: string;
          content: string;
          author: string;
          createdAt: number;
          reactions: { [reaction: string]: string[] };
          replies?: any[];
          extensions?: object;
        };
      } = {};

      // Organize posts and replies
      rawPosts.forEach((post) => {
        const postId = post.path.split("/").pop() || "";
        const content = post.doc.msg;
        const author = post.meta.createdBy;
        const createdAt = post.meta.createdAt;
        const reactions = post.doc.reactions || {};
        let extensions = null;

        if (post.doc.extensions?.p2group07Polls) {
          try {
            const parsedExtensions =
              typeof post.doc.extensions === "string"
                ? JSON.parse(post.doc.extensions)
                : post.doc.extensions;

            // Check that extension is p2group07Polls
            if (parsedExtensions.p2group07Polls) {
              extensions = {
                p2group07Polls: JSON.parse(parsedExtensions.p2group07Polls),
              };
            } else {
              extensions = parsedExtensions;
            }
          } catch (e) {
            slog.warn("Failed to parse extensions for post:", [
              "postId",
              postId,
            ]);
          }
        }

        // Store each post/reply in postsById by its ID
        postsById[postId] = {
          id: postId,
          content,
          author,
          createdAt,
          reactions,
          // Init an empty replies array
          replies: [],
          extensions,
        };
      });

      // Build the nested structure
      const topLevelPosts: Array<{
        id: string;
        content: string;
        author: string;
        createdAt: number;
        reactions: any;
        replies?: any[];
        extensions?: any;
      }> = [];

      rawPosts.forEach((post) => {
        slog.info("Pushing post:", ["post", post]);
        const postId = post.path.split("/").pop() || "";
        const parentId = post.doc.parent
          ? post.doc.parent.split("/").pop() || ""
          : null;

        if (parentId && postsById[parentId]) {
          // If the post has a parent, add it as a reply to the parent post
          postsById[parentId].replies?.push(postsById[postId]);
        } else {
          // If it has no parent, it's a top-level post
          topLevelPosts.push(postsById[postId]);
        }
      });

      // Sort top-level posts and replies
      topLevelPosts.sort((a, b) => a.createdAt - b.createdAt);
      topLevelPosts.forEach((post) => {
        if (post.replies) {
          post.replies.sort((a, b) => a.createdAt - b.createdAt);
        }
      });

      this.postView.updatePosts(topLevelPosts);
    } catch (error) {
      slog.error("ChannelController: Error fetching posts", ["error", error]);
      this.sendErrorToastRequest(
        "An error occurred while loading the posts. Please try again.",
      );
      this.postView.updatePosts([]);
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
