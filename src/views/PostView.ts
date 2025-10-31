import { slog } from "../slog";

/**
 * Types for posts, reactions, extensions, and replies.
 */

// Represents the reactions in a post
export type Reactions = {
  [reactionType: string]: string[];
};

// Represents extensions as key-value pairs
export type Extensions = {
  [key: string]: string;
};

// Represents a nested post structure for replies
export type Replies = Post[];

// Represents the overall structure of a post
export type Post = {
  id: string;
  content: string;
  author: string;
  createdAt: number;
  reactions?: Reactions;
  extensions?: Extensions;
  parentId?: string;
  replies?: Replies;
};

/**
 * @class PostView
 * Custom element that renders the post view for a selected channel.
 * Displays messages and provides an interface to add new posts.
 */
export class PostView extends HTMLElement {
  private postList: HTMLElement;
  private posts: Post[] = [];
  private postsMap: { [id: string]: Post } = {};
  private onPostSubmit?: (content: string) => void;

  constructor() {
    super();
    slog.info("PostView Initializing");
    this.handlePollVote = this.handlePollVote.bind(this);
    const shadow = this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>

        /* General layout of post view */
        .post-view {
          position: absolute;
          top: 60px;
          left: 300px; 
          width: calc(100vw - 300px);
          height: calc(100vh - 150px); 
          display: flex;
          flex-direction: column;
          background-color: white;
          z-index: 998;         
        }
    
        /* Container for the posts */
        .post-container {
          padding: 1rem;
          overflow-y: auto;
          height: calc(100vh - 150px); 
          padding-top: 20px;
        }

        /* Styling for individual posts */
        .post-item {
          padding-top: 1rem;
          padding-left: 1rem;
          padding-right: 1rem;
          padding-bottom: 0.2rem;
          margin-bottom: 1.5rem;
          background-color: #ffffff;
          border-radius: 8px;
          box-shadow: 0 0 20px rgba(0, 0, 0, 0.1);
          position: relative;
        }

        /* Styling for replies */
        .replies-container {
          margin-left: 20px;
          padding-left: 10px;
          border-left: 2px solid #e0e0e0;
        }

        /* Style for Metadata of posts */
        .post-metadata {
          margin-bottom: 0.5rem;
          margin-left: 1rem;
        }

        .post-author {
          font-size: 16px;
          font-weight: bold; 
          color: #302c4c; 
        }

        .post-date {
          font-size: 13px;
          font-weight: normal; /* Normal weight for the date */
          color: #aaa; /* Lighter color for the timestamp */
        }

        .reply-button {
          position: absolute; /* To position it within the post item */
          top: 10px; /* Align to the top-right corner */
          right: 10px;
          cursor: pointer;
          color: #302c4c;
          transition: color 0.3s; /* Smooth hover transition */
          transition: background-color 0.3s;
          border-radius: 100%;
          padding: 3px;
        }

        .reply-button:hover {
          color: #f84c4c;
          background-color: #e0e0e0;
        }

        .post-content, .poll-container {
          margin-bottom: 0.5rem;
          margin-left: 1rem;
          font-size: 15px; /* Adjust font size */
          color: #282b28; /* Set font color */
          line-height: 1.6; /* Adjust line spacing */
          font-weight: 250; /* Set font weight */
          white-space: normal;
          word-wrap: break-word;
        }

        .poll-container {
          background-color: #f8f4f4;
          padding: 12px;
          display: flex;
          flex-direction: column;
          border-radius: 8px;
          border: none;
        }

        .poll-question {
          font-weight: 700;
          color: #302c4c;
        }

        .poll-answer {
          padding: 8px;
          border-radius: 8px;
          border: none;
          margin: 4px;
          text-align: left;
          background-color: #ffffff;
          font-weight: 250;
          color: #282b28;
          font-size: 15px;
          transition: background-color 0.3s;
          cursor: pointer;
        }

        .poll-answer:hover {
          background-color: #f84c4c;
          color: white;
        }

        /* Reactions container styling */
       .reactions {
          display: flex;
          justify-content: flex-start; /* Align items to the left */
          margin: 0; /* Reset any margin */
          padding: 0; /* Reset padding */
          gap: 15px;
          font-size: 12px;
          color: #302c4c;
          cursor: pointer;
          margin-bottom: 1rem;
          margin-left: 1rem;
        }

       .reaction {
          cursor: pointer;
          border-radius: 32px;
          display: flex;
          align-items: center;
          gap: 5px;
          background-color: #f8f4f4;
          padding-top: 3px;
          padding-bottom: 3px;
          padding-left: 6px;
          padding-right: 6px;
          font-weight: 200px;
        }

        .reaction-count {
          font-size: 12px;
        }

        .reaction:hover {
          background-color: #e0e0e0;
        }

        .post-input {
          display: flex;
          flex-direction: column;
          align-items: start;
          justify-content: flex-start;
          padding: 0.8rem;
          background-color: #fff;
          position: fixed;
          bottom: 0;
          z-index: 999;
          width: calc(100vw - 310px);
          height: auto;
          box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
        }

        .post-textarea {
          font-family: arial;
          border-radius: 32px;
          background-color: #f8f4f4;
          resize: vertical;
          border: none;
          min-height: 30px;
          max-height: 400px;
          font-size: 16px; /* Match font size */
          line-height: 1.5; /* Ensure proper alignment */
          padding-left: 20px;
          padding-top: 10px;
          height: 30px;
          width: calc(100vw - 350px);
        }

        .reply-input-container {
          position: relative; /* Parent container for relative positioning */
          margin-left: 2rem; /* Adjust for hierarchy indentation */
           /* Optional, for some spacing if needed */
          margin-right: 10px;
        }
        
        .reply-input {
          width: 98%;
          font-family: arial;
          left: 0; /* Start from the left */
          right: 0; /* Extend to the right edge */
          border-radius: 8px;
          background-color: white;
          border: 1.5px solid #302c4c;
          font-size: 14px;
          padding: 10px;
          resize: vertical;
          min-height: 30px;
          max-height: 400px;
        }

        .cancel-reply-button {
          background-color: #aaa;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 8px;
          transition: background-color 0.3s;
          cursor: pointer;
        }

        .cancel-reply-button:hover {
          background-color: #f84c4c;
        }

        .send-reply-button {
          background-color: #302c4c;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 8px;
          cursor: pointer;
        }

        .reply-post-buttons {
          display: flex;
          align-items: center;
          justify-content: start;
          gap: 10px;
          font-size: 20px;
        }

        .send-and-cancel-reply-buttons {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .beneath-reply-textarea {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-top: 4px;
          padding-left: 4px;
          padding-bottom: 4px;
          padding-right: 0px;
        }

        .beneath-textarea {
          display: flex;
          align-items: center;
          justify-content: start;
          margin-left: 20px;
          margin-top: 4px;
        }

        .post-submit {
          display: flex; /* Ensures content inside is flex-aligned */
          align-items: center; /* Vertically centers the icon */
          justify-content: center;
          border: none;
          background-color: white;
          color: #f84c4c;
          cursor: pointer;
          border-radius: 100%;
          position: fixed;
          right: 20px;
          font-size: 25px;
          padding: 5px;
          margin-top: 4px;
        }

        .post-submit:hover {
          background-color: #e0e0e0;
        }

        .post-textarea::placeholder {
          color: #aaa; /* Style the placeholder text */
          font-size: 16px; /* Match font size */
          line-height: 1.5; /* Ensure proper alignment */
        }

        .post-buttons {
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1001;
          gap: 10px;
          font-size: 20px;
          padding-top: 0px;
        }

        .bold-button {
          color: black;
        }

        .bold-button, .italic-button, .link-button, .create-poll-button {
          border-radius: 100%;
          padding: 2px;
          transition: background-color 0.3s;
          cursor: pointer;
        }

        .bold-button:hover, .italic-button:hover, .link-button:hover, .create-poll-button:hover {
          background-color: #e0e0e0;
        }

        .emoji-button {
          background-color: white;
          border: none;
          cursor: pointer;
          border-radius: 50%;
          font-size: 20px;
          color: #aaa;
          transition: color 0.3s;
        }
    
        .emoji-button:hover {
          color: #f84c4c;
        }

        .emoji-panel {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 1.5px;
          border: none;
          background-color: #f8f4f4;
          border-radius: 32px;
          margin: 0;
        }

        .emoji-panel-button {
          border: none;
          font-size: 15px;
          padding: none;
          background-color: transparent;
          display: flex;
          align-items: center;
          border-radius: 100%;
          transition: background-color 0.3s;
        }

        .emoji-panel-button:hover {
          background-color: #e0e0e0;
        }
      </style>
      
      <section class="post-view">
        <section class="post-container" id="postList"></section>
        <section class="post-input" id="postInput">
          <textarea class="post-textarea" id="postTextarea" placeholder="Write a message..."></textarea>
          <section class="beneath-textarea">
            <section class="post-buttons" id="postButtons">
              <iconify-icon icon="octicon:bold-24" class="bold-button" aria-label="Bold button" id="boldButton"></iconify-icon>
              <iconify-icon icon="tabler:italic" class="italic-button" aria-label="Italic button" id="italicButton"></iconify-icon>
              <iconify-icon icon="material-symbols:link" class="link-button" aria-label="Link button" id="linkButton"></iconify-icon>
              <iconify-icon icon="mdi:emoji" class="emoji-button" aria-label="Insert emoji" id="emojiButton"></iconify-icon>
              <section class="emoji-panel" id="emojiPanel" style="display: none;">
              <button class="emoji-panel-button" data-type=":smile:" data-icon="noto:smiling-face-with-smiling-eyes">
                <iconify-icon icon="noto:smiling-face-with-smiling-eyes" aria-label="Smiling face emoji"></iconify-icon>
              </button>
              <button class="emoji-panel-button" data-type=":frown:" data-icon="noto:slightly-frowning-face">
                <iconify-icon icon="noto:slightly-frowning-face" aria-label="Slightly frowning face emoji"></iconify-icon>
              </button>
              <button class="emoji-panel-button" data-type=":like:" data-icon="noto:thumbs-up">
                <iconify-icon icon="noto:thumbs-up" aria-label="Thumbs up emoji"></iconify-icon>
              </button>
              <button class="emoji-panel-button" data-type=":celebrate:" data-icon="noto:party-popper">
                <iconify-icon icon="noto:party-popper" aria-label="Party popper emoji"></iconify-icon>
              </button>
              </section>
              <iconify-icon icon="fluent:poll-20-regular" class="create-poll-button" aria-label="Create poll button" id="createPollButton"></iconify-icon>
            </section>
            <iconify-icon icon="fluent:send-20-filled" class="post-submit" id="postSubmit" aria-label="Send post"></iconify-icon>
          </section>
        </section>
      </section
    `;

    this.postList = shadow.getElementById("postList") as HTMLElement;
    const postTextarea = shadow.getElementById(
      "postTextarea",
    ) as HTMLTextAreaElement;
    const postSubmit = shadow.getElementById("postSubmit") as HTMLButtonElement;
    const emojiButton = shadow.getElementById(
      "emojiButton",
    ) as HTMLButtonElement;
    const boldButton = shadow.getElementById("boldButton") as HTMLButtonElement;
    const italicButton = shadow.getElementById(
      "italicButton",
    ) as HTMLButtonElement;
    const linkButton = shadow.getElementById("linkButton") as HTMLButtonElement;
    const emojiPanel = shadow.getElementById("emojiPanel") as HTMLElement;
    const createPollButton = shadow.getElementById(
      "createPollButton",
    ) as HTMLButtonElement;

    // adds a newline character to input textarea if shift + enter is pressed
    postTextarea.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.shiftKey) {
        event.preventDefault(); // Prevent the default behavior (like submitting a form)
        slog.info("shift enter clicked");
        const start = postTextarea.selectionStart;
        const end = postTextarea.selectionEnd;
        const text = postTextarea.value;

        // Insert '\n' at the cursor position
        const insertion = "\\n";
        postTextarea.value = text.slice(0, start) + insertion + text.slice(end);

        // Move the cursor to just after the inserted '\n'
        postTextarea.selectionStart = postTextarea.selectionEnd = start + 2;

        // Refocus the textarea to keep it active
        postTextarea.focus();
      }

      // check for just "enter" key to submit post
      // Check for "Enter" (without Shift) to submit the post
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault(); // Prevent default behavior for "Enter"

        const postContent = postTextarea.value.trim(); // Trim whitespace

        // Only submit if there's content
        if (postContent.length > 0) {
          // Trigger the post submission logic
          postSubmit.click(); // Simulate a click on the submit button

          // Clear the textarea after submission
          postTextarea.value = "";
        }
      }
    });

    emojiPanel.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;

      // Traverse up to the parent button if the icon inside it is clicked
      const button = target.closest(".emoji-panel-button") as HTMLElement;

      if (button) {
        const emojiType = button.getAttribute("data-type"); // Get the type, e.g., ":smile:"
        //const emojiIcon = button.getAttribute("data-icon"); // Get the Iconify icon name

        // Insert the emoji type or icon (based on preference) into the textarea
        if (emojiType) {
          const cursorPos = postTextarea.selectionStart;
          const textBefore = postTextarea.value.substring(0, cursorPos);
          const textAfter = postTextarea.value.substring(cursorPos);

          // Add the type (e.g., ":smile:") to the textarea
          postTextarea.value = `${textBefore}${emojiType}${textAfter}`;

          // Refocus on the textarea and adjust cursor position
          postTextarea.focus();
          postTextarea.selectionStart = cursorPos + emojiType.length;
          postTextarea.selectionEnd = cursorPos + emojiType.length;
        }
      }
    });

    createPollButton.addEventListener("click", () => {
      slog.info("Create poll button clicked");
      slog.info("Insert logic to open poll creation modal");
      window.dispatchEvent(
        new CustomEvent("openPollCreation", { bubbles: true }),
      );
    });

    // listen for post submission
    postSubmit.addEventListener("click", () => {
      // slog.info("PostView: Post submitted");
      if (this.onPostSubmit && postTextarea.value) {
        // Clear the textarea after submission
        this.onPostSubmit(postTextarea.value);
        postTextarea.value = "";
      }
    });

    // Handle emoji button click
    emojiButton.addEventListener("click", (event) => {
      // slog.info("Emoji button clicked");
      // Logic to open emoji picker or insert emoji
      const emojiPanel = shadow.getElementById("emojiPanel") as HTMLElement;
      // toggle visibility of emoji panel
      if (emojiPanel.style.display === "none") {
        emojiPanel.style.display = "flex";
      } else {
        emojiPanel.style.display = "none";
      }

      // prevent event propagation
      event.stopPropagation();
    });

    // Handle bold button click
    boldButton.addEventListener("click", () => {
      // slog.info("Bold button clicked");
      // Bold selected text
      const start = postTextarea.selectionStart;
      const end = postTextarea.selectionEnd;
      const text = postTextarea.value;

      if (start === end) {
        const insertion = "****";
        postTextarea.value = text.slice(0, start) + insertion + text.slice(end);

        // set cursor position between ** and **
        postTextarea.selectionStart = start + 2;
        postTextarea.selectionEnd = start + 2;
      } else {
        const selectedText = text.slice(start, end);
        const wrappedText = `**${selectedText}**`;
        postTextarea.value =
          text.slice(0, start) + wrappedText + text.slice(end);

        // Maintain the selection of the wrapped text
        postTextarea.selectionStart = start;
        postTextarea.selectionEnd = end + 4; // Add 4 for the added `**` before and after
      }

      // refocus on the textarea
      postTextarea.focus();
    });

    // Handle italic button click
    italicButton.addEventListener("click", () => {
      // slog.info("Italic button clicked");
      // Logic to italicize selected text
      const start = postTextarea.selectionStart;
      const end = postTextarea.selectionEnd;
      const text = postTextarea.value;

      if (start === end) {
        const insertion = "**";
        postTextarea.value = text.slice(0, start) + insertion + text.slice(end);

        // set cursor position between * and *
        postTextarea.selectionStart = start + 1;
        postTextarea.selectionEnd = start + 1;
      } else {
        const selectedText = text.slice(start, end);
        const wrappedText = `*${selectedText}*`;
        postTextarea.value =
          text.slice(0, start) + wrappedText + text.slice(end);

        // Maintain the selection of the wrapped text
        postTextarea.selectionStart = start;
        postTextarea.selectionEnd = end + 2; // Add 4 for the added `**` before and after
      }

      // refocus on the textarea
      postTextarea.focus();
    });

    // Handle link button click
    linkButton.addEventListener("click", () => {
      // slog.info("Link button clicked");

      // Get the current selection and textarea content
      const start = postTextarea.selectionStart;
      const end = postTextarea.selectionEnd;
      const text = postTextarea.value;

      const selectedText = text.slice(start, end) || "link text";
      const markdownLink = `[${selectedText}](url)`;

      // Insert markdown link format at the cursor position
      postTextarea.value =
        text.slice(0, start) + markdownLink + text.slice(end);

      // Position cursor to highlight "url" for editing
      const urlStart = start + markdownLink.indexOf("url");
      const urlEnd = urlStart + 3;

      postTextarea.focus();
      postTextarea.selectionStart = urlStart;
      postTextarea.selectionEnd = urlEnd;
    });

    // changed back to show posts
    window.addEventListener("workspaceSelected", () => this.hidePosts());

    //hide posts when a workspace is delete
    window.addEventListener("workspaceDeleted", () => this.hidePosts());

    //hide posts when current channel is deleted
    window.addEventListener("currentChannelDeleted", () => this.hidePosts());

    window.addEventListener("sendPoll", (event) => {
      const { question, answers } = (event as CustomEvent).detail;

      // Simulate a post submit with the poll content
      const pollContent = this.formatPollContent(question, answers);
      this.handlePollSubmission(pollContent);
    });
  }

  /**
   * Retrieves a post element by its data-post-id attribute.
   *
   * This method searches within the shadow DOM for an element with a matching data-post-id
   * attribute and returns it if found. If no matching element is found, it returns null.
   *
   * @param {string} postId - The unique identifier of the post.
   * @returns {HTMLElement | null} The corresponding post element or null if not found.
   */
  getPostById(postId: string): HTMLElement | null {
    return this.shadowRoot?.querySelector(`[data-post-id="${postId}"]`) || null;
  }

  /**
   * Shows the post view.
   */
  showPosts() {
    const postView = this.shadowRoot?.querySelector(
      ".post-view",
    ) as HTMLElement;
    if (postView) {
      // Show the posts
      postView.style.display = "flex";
    }
    const postInput = this.shadowRoot?.querySelector(
      ".post-input",
    ) as HTMLElement;
    if (postInput) {
      postInput.style.display = "flex";
    }
  }

  /**
   * Hides the post view.
   */
  hidePosts() {
    const postView = this.shadowRoot?.querySelector(
      ".post-view",
    ) as HTMLElement;
    if (postView) {
      // Hide the posts
      postView.style.display = "none";
    }
  }

  /**
   * Sets a callback to handle post submission.
   * @param {(content: string) => void} callback - Function to call when a post is submitted.
   */
  setOnPostSubmit(callback: (content: string) => void): void {
    this.onPostSubmit = callback;
  }

  /**
   * Updates the post list with the provided posts.
   * @param {Post[]} posts - List of posts to display.
   */
  updatePosts(posts: Post[]): void {
    this.posts = posts;
    // update the posts map
    const addPostToMap = (post: Post) => {
      this.postsMap[post.id] = post;

      // If the post has replies, recursively add them to the map
      if (post.replies && post.replies.length > 0) {
        post.replies.forEach(addPostToMap);
      }
    };

    // Process all top-level posts
    posts.forEach(addPostToMap);

    this.posts.sort((a, b) => a.createdAt - b.createdAt);
    this.renderPosts();
  }

  /**
   * Helper to create a post or reply item with appropriate styling, hierarchy, and reactions.
   * @param {Post} post - The post object containing content, metadata, reactions, and replies.
   * @param {number} level - Hierarchical level for indentation.
   * @returns {HTMLElement} - The created post element.
   */
  private createPostItem(post: Post, level: number): HTMLElement {
    const postItem = document.createElement("article");
    postItem.className = "post-item";
    postItem.setAttribute("data-post-id", post.id);
    postItem.style.paddingLeft = `0px`;

    // Format timestamp
    const date = new Date(post.createdAt);
    const formattedDate = `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;

    // Post metadata (author, timestamp)
    const metadata = document.createElement("section");
    metadata.className = "post-metadata";

    const author = document.createElement("b");
    author.className = "post-author";
    author.textContent = post.author;

    const dateElement = document.createElement("time");
    dateElement.className = "post-date";
    dateElement.textContent = ` - ${formattedDate}`;

    metadata.appendChild(author);
    metadata.appendChild(dateElement);

    postItem.appendChild(metadata);

    // Add Reply Button
    const replyButton = document.createElement("iconify-icon");
    replyButton.setAttribute("icon", "ic:baseline-reply");
    replyButton.setAttribute("width", "24");
    replyButton.setAttribute("height", "24");
    replyButton.className = "reply-button";
    replyButton.setAttribute("aria-label", "Reply to this post");

    replyButton.addEventListener("click", () => this.handleReply(post.id));
    postItem.appendChild(replyButton);

    // check if post is a poll
    if (post.extensions?.p2group07Polls) {
      const poll = post.extensions?.p2group07Polls;
      const pollContainer = document.createElement("section");
      pollContainer.className = "poll-container";

      // Poll Question
      const pollQuestion = document.createElement("section");
      pollQuestion.className = "poll-question";
      pollQuestion.innerHTML = this.formatPostContent(post.content);
      pollContainer.appendChild(pollQuestion);

      // Poll Choices
      Object.entries(poll).forEach(([choice, voters]) => {
        const optionButton = document.createElement("button");
        optionButton.textContent = `${choice}`;
        optionButton.className = "poll-answer";
        optionButton.addEventListener("click", () => {
          slog.info(choice);
          this.handlePollVote(post.id, choice);
        });
        pollContainer.appendChild(optionButton);
      });

      postItem.appendChild(pollContainer);
    } else {
      slog.info("Post is not a poll", ["post", post]);
      // Post content
      const content = document.createElement("section");
      content.className = "post-content";
      //content.textContent = post.content;
      content.innerHTML = this.formatPostContent(post.content);
      postItem.appendChild(content);
    }

    // Reactions
    const reactions = document.createElement("ul");
    reactions.className = "reactions";

    // Reaction icons with corresponding keys in the JSON data
    const reactionTypes = [
      { type: ":smile:", icon: "noto:smiling-face-with-smiling-eyes" },
      { type: ":frown:", icon: "noto:slightly-frowning-face" },
      { type: ":like:", icon: "noto:thumbs-up" },
      { type: ":celebrate:", icon: "noto:party-popper" },
    ];

    reactionTypes.forEach(({ type, icon }) => {
      const reactionButton = document.createElement("aside");
      reactionButton.className = "reaction";

      // Create icon element
      const iconElement = document.createElement("iconify-icon");
      iconElement.setAttribute("icon", icon);
      iconElement.setAttribute("width", "18");
      iconElement.setAttribute("height", "18");

      // Add aria-label based on reaction type
      const ariaLabel = type
        .replace(":", "") // Remove colons
        .replace("-", " "); // Replace dashes with spaces for readability
      iconElement.setAttribute("aria-label", `${ariaLabel} reaction`);

      // Fetch reaction count from post.reactions and handle undefined reactions gracefully
      const reactionCount = post.reactions?.[type]?.length || 0;
      const countText = document.createElement("section");
      countText.className = "reaction-count";
      countText.textContent = `${reactionCount}`;

      // Append icon and count text
      reactionButton.appendChild(iconElement);
      reactionButton.appendChild(countText);

      reactionButton.addEventListener("click", () =>
        this.handleReaction(post.id, type, post.reactions?.[type] || []),
      );
      reactions.appendChild(reactionButton);
    });

    postItem.appendChild(reactions);

    // Render nested replies within the postItem itself
    if (post.replies && post.replies.length > 0) {
      const repliesContainer = document.createElement("aside");
      repliesContainer.className = "replies-container";
      post.replies
        .sort((a, b) => a.createdAt - b.createdAt)
        .forEach((reply) => {
          const replyItem = this.createPostItem(reply, level + 1);
          repliesContainer.appendChild(replyItem);
        });
      // Append replies to the main postItem
      postItem.appendChild(repliesContainer);
    }
    return postItem;
  }

  /**
   * Handles poll vote for a post based on the current user's ID.
   * @param {string} postId - The post ID to react to.
   * @param {string} selectedAnswer - The poll answer selected to vote for.
   */
  handlePollVote(postId: string, selectedAnswer: string): void {
    // logic similar to adding a reaction
    slog.info("Selected answer:", ["answer", selectedAnswer]);
    const event = new CustomEvent("voteOnPoll", {
      detail: { postId, selectedAnswer },
      bubbles: true,
      composed: true,
    });
    this.dispatchEvent(event);
    slog.info("completely finished handling poll vote");
  }

  /**
   * Creates a reaction button with the given type, icon, and count.
   * @param postId - The ID of the post to associate with the reaction.
   * @param type - The reaction type (e.g., ":smile:").
   * @param icon - The iconify icon string for the reaction.
   * @param count - The count of reactions.
   * @param users - The list of users who reacted with this type.
   * @returns The created reaction button element.
   */
  private createReactionButton(
    postId: string,
    type: string,
    icon: string,
    count: number,
    users: string[],
  ): HTMLElement {
    const reactionButton = document.createElement("aside");
    reactionButton.className = "reaction";

    // Create icon element
    const iconElement = document.createElement("iconify-icon");
    iconElement.setAttribute("icon", icon);
    iconElement.setAttribute("width", "18");
    iconElement.setAttribute("height", "18");

    // Add aria-label for accessibility
    const ariaLabel = type.replace(":", "").replace("-", " ");
    iconElement.setAttribute("aria-label", `${ariaLabel} reaction`);

    // Create count element
    const countText = document.createElement("section");
    countText.className = "reaction-count";
    countText.textContent = `${count}`;

    // Append icon and count to the reaction button
    reactionButton.appendChild(iconElement);
    reactionButton.appendChild(countText);

    // Add click event listener for toggling reactions
    reactionButton.addEventListener("click", () => {
      this.handleReaction(postId, type, users);
    });

    return reactionButton;
  }

  /**
   * Simulates a post submission for a poll.
   * @param content - The formatted poll content.
   */
  private handlePollSubmission(content: string): void {
    if (this.onPostSubmit) {
      this.onPostSubmit(content);
      slog.info("submitting post (last step in PostView).");
    } else {
      slog.error("PostView: No post submission handler is set.");
    }
  }

  /**
   * Formats the poll content into a string.
   * @param question - The poll question.
   * @param answers - The poll answers.
   * @returns Formatted content string.
   */
  private formatPollContent(question: string, answers: string[]): string {
    let formattedContent = `**Poll:** ${question}\n`;
    answers.forEach((answer, index) => {
      formattedContent += `Option ${index + 1}: ${answer}\n`;
    });
    slog.info(formattedContent);
    return formattedContent;
  }

  /**
   * Adds a new post dynamically.
   * @param post - The new post object.
   */
  addPost(post: Post): void {
    // Skip adding if the post already exists
    if (this.postsMap[post.id]) {
      slog.info("Post already exists, skipping add:", ["postId", post.id]);
      return;
    }
    slog.info("Adding new post:", ["postId", post.id]);

    this.posts.push(post);
    this.postsMap[post.id] = post;
    this.posts.sort((a, b) => a.createdAt - b.createdAt);
    this.renderOnePost(post);
  }

  /**
   * Adds a new reply to a post dynamically.
   * @param parentPostId - The ID of the parent post to reply to.
   * @param reply - The new reply object.
   */
  addReply(parentPostId: string, reply: Post): void {
    const parentPost = this.postsMap[parentPostId];
    if (!parentPost) {
      slog.error(`Parent post with ID ${parentPostId} not found.`);
      window.dispatchEvent(
        new CustomEvent("errorToastRequested", {
          detail: {
            message: `Parent post with ID ${parentPost} not found.`,
          },
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }

    slog.info("Current map of posts:", ["map", this.postsMap]);

    // Skip adding if the reply already exists
    if (this.postsMap[reply.id]) {
      slog.info("Reply already exists, skipping add:", ["replyId", reply.id]);
      return;
    }

    // slog.info("View: adding new reply:", ["replyId", reply.id]);

    // Add reply to the map
    this.postsMap[reply.id] = reply;

    // Initialize parent's replies array if not set
    if (!parentPost.replies) {
      parentPost.replies = [];
    }

    // Add the reply to the parent's replies
    parentPost.replies.push(reply);
    // slog.info("View: added reply to parent post:", ["parentId", parentPostId]);

    this.renderPosts();
  }

  /**
   * Renders a single post and appends it to the post list.
   *
   * This method sorts the posts by their creation date, creates a post element using the
   * provided post data, and appends the resulting element to the post list.
   *
   * @param {Post} post - The post data to be rendered.
   */
  private renderOnePost(post: Post): void {
    // sort posts by createdAt
    this.posts.sort((a, b) => a.createdAt - b.createdAt);
    const postElement = this.createPostItem(post, 0);
    this.postList.appendChild(postElement);
  }

  /**
   * Renders the posts in the internal state.
   */
  private renderPosts(): void {
    this.postList.innerHTML = "";
    // Only top-level posts
    const topLevelPosts = this.posts.filter((post) => !post.parentId);
    topLevelPosts.sort((a, b) => a.createdAt - b.createdAt);

    topLevelPosts.forEach((post) => {
      // slog.info("Rendering post:", ["postId", post.id]);
      const postElement = this.createPostItem(post, 0);
      this.postList.appendChild(postElement);
    });
  }

  /**
   * Updates reactions for a specific post.
   * @param postId - The ID of the post to update.
   * @param reaction - The updated reaction object.
   */
  updateReaction(postId: string, reaction: Reactions): void {
    slog.info("Updating reaction", ["postId", postId]);

    const postElement = this.shadowRoot?.querySelector(
      `[data-post-id="${postId}"]`,
    );
    if (!postElement) {
      slog.error("Post element not found for postId:", ["postId", postId]);
      window.dispatchEvent(
        new CustomEvent("errorToastRequested", {
          detail: {
            message: `Post element not found for post ID ${postId}`,
          },
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }

    const reactionsContainer = postElement.querySelector(
      ".reactions",
    ) as HTMLElement;
    if (!reactionsContainer) {
      slog.error("Reactions container not found for postId:", [
        "postId",
        postId,
      ]);
      window.dispatchEvent(
        new CustomEvent("errorToastRequested", {
          detail: {
            message: `Reaction container not found for post ${postId}`,
          },
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }

    reactionsContainer.innerHTML = ""; // Clear existing reactions
    const reactionTypes = [
      { type: ":smile:", icon: "noto:smiling-face-with-smiling-eyes" },
      { type: ":frown:", icon: "noto:slightly-frowning-face" },
      { type: ":like:", icon: "noto:thumbs-up" },
      { type: ":celebrate:", icon: "noto:party-popper" },
    ];
    reactionTypes.forEach(({ type, icon }) => {
      const reactionCount = reaction[type]?.length || 0;
      const reactionButton = this.createReactionButton(
        postId,
        type,
        icon,
        reactionCount,
        reaction[type] || [],
      );
      reactionsContainer.appendChild(reactionButton);
    });

    slog.info("Reaction updated successfully for postId:", ["postId", postId]);
  }

  /**
   * Updates reactions for a specific post.
   * @param postId - The ID of the post to update.
   * @param updatedVotes - The updated extension object.
   */
  updatePollVote(postId: string, updatedVotes: {}): void {
    slog.info("Updating poll vote", ["postId", postId]);
    slog.info("Initial updatedVotes: ", ["updatedVotes", updatedVotes]);

    const postElement = this.shadowRoot?.querySelector(
      `[data-post-id="${postId}"]`,
    );
    if (!postElement) {
      slog.error("Post element not found for postId:", ["postId", postId]);
      return;
    }

    const pollContainer = postElement.querySelector(
      ".poll-container",
    ) as HTMLElement;
    if (!pollContainer) {
      slog.error("Poll container not found for postId:", ["postId", postId]);
      return;
    }

    pollContainer.innerHTML = ""; // Clear existing vote

    const post = this.postsMap[postId];
    if (!post) {
      slog.error("Post not found in the posts map for postId:", [
        "postId",
        postId,
      ]);
      return;
    }

    //const poll = post.extensions?.p2group07Polls;

    // Poll Question
    const pollQuestion = document.createElement("section");
    pollQuestion.className = "poll-question";
    pollQuestion.innerHTML = this.formatPostContent(post.content);
    pollContainer.appendChild(pollQuestion);

    // Poll Choices
    slog.info("Poll choices: ", ["poll", updatedVotes]);

    // Calculate total votes
    const totalVotes = Object.values(updatedVotes).reduce<number>(
      (sum, voters) => {
        const voterList = Array.isArray(voters) ? (voters as string[]) : [];
        return sum + voterList.length;
      },
      0,
    );

    const poll =
      typeof updatedVotes === "string"
        ? JSON.parse(updatedVotes)
        : updatedVotes;

    Object.entries(poll).forEach(([choice, voters]) => {
      if (!Array.isArray(voters)) {
        slog.error("Invalid voters format:", ["voters", voters]);
        return;
      }
      const voterList = Array.isArray(voters) ? (voters as string[]) : [];
      const voteCount = voterList.length;
      const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0;
      const optionButton = document.createElement("button");
      optionButton.className = "poll-answer";
      optionButton.textContent = `${choice} (${voteCount} votes)`;

      // Add background gradient to represent the percentage of votes
      optionButton.style.background = `linear-gradient(to right, #f84c4c ${percentage}%, #ffffff ${percentage}%)`;

      optionButton.addEventListener("click", () => {
        slog.info(choice);
        this.handlePollVote(post.id, choice);
      });
      pollContainer.appendChild(optionButton);
    });

    slog.info("Vote updated successfully for postId:", ["postId", postId]);
  }

  /**
   * Handles reaction toggle (add/remove) for a post based on the current user's ID.
   * Includes the list of users who reacted in the event details.
   * @param {string} postId - The post ID to react to.
   * @param {string} reactionType - The type of reaction.
   * @param {string[]} users - The list of users who reacted with this type.
   */
  private handleReaction(
    postId: string,
    reactionType: string,
    users: string[],
  ): void {
    const event = new CustomEvent("reactToPost", {
      detail: { postId, reactionType, users },
      bubbles: true,
      composed: true,
    });
    this.dispatchEvent(event);
  }

  private handleReply(parentPostId: string): void {
    // Close any currently open reply inputs
    const existingReplyInput = this.shadowRoot?.querySelector(
      ".reply-input-container",
    );
    if (existingReplyInput) {
      existingReplyInput.remove();
    }

    // find parent post container
    const parentPost = this.shadowRoot?.querySelector(
      `[data-post-id="${parentPostId}"]`,
    );
    if (!parentPost) {
      slog.error("Parent post not found");
      window.dispatchEvent(
        new CustomEvent("errorToastRequested", {
          detail: {
            message: `Parent post not found`,
          },
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }
    const postInput = this.shadowRoot?.querySelector(
      ".post-input",
    ) as HTMLElement;
    if (postInput) {
      // Hide the post input textarea at the bottom
      postInput.style.display = "none";
    }
    // extend post view to the bottom
    const postView = this.shadowRoot?.querySelector(
      ".post-view",
    ) as HTMLElement;
    if (postView) {
      postView.style.height = "calc(100vh - 60px)";
    }

    const postContainer = this.shadowRoot?.querySelector(
      ".post-container",
    ) as HTMLElement;
    if (postContainer) {
      postContainer.style.height = "calc(100vh - 60px)";
    }

    // create a new textarea for replying
    //const replyContainer = document.getElementById("postInput");
    const replyContainer = document.createElement("section");
    replyContainer.classList.add("reply-container");

    // Create a container for the reply input
    const replyInputContainer = document.createElement("section");
    replyInputContainer.classList.add("reply-input-container");

    const replyInput = document.createElement("textarea");
    replyInput.classList.add("reply-input");
    replyInput.placeholder = "Write a reply...";

    // Create an emoji panel for the reply input
    const emojiPanel = document.createElement("section");
    emojiPanel.classList.add("emoji-panel");
    emojiPanel.style.display = "none";

    // Define emojis for the panel
    const emojis = [
      { type: ":smile:", icon: "noto:smiling-face-with-smiling-eyes" },
      { type: ":frown:", icon: "noto:slightly-frowning-face" },
      { type: ":like:", icon: "noto:thumbs-up" },
      { type: ":celebrate:", icon: "noto:party-popper" },
    ];

    emojis.forEach(({ type, icon }) => {
      const emojiButton = document.createElement("button");
      emojiButton.classList.add("emoji-panel-button");
      emojiButton.setAttribute("data-type", type);

      const emojiIcon = document.createElement("iconify-icon");
      emojiIcon.setAttribute("icon", icon);
      emojiIcon.setAttribute("aria-label", type);

      emojiButton.appendChild(emojiIcon);
      emojiButton.addEventListener("click", () => {
        const cursorPos = replyInput.selectionStart;
        const textBefore = replyInput.value.substring(0, cursorPos);
        const textAfter = replyInput.value.substring(cursorPos);
        replyInput.value = `${textBefore}${type}${textAfter}`;
        replyInput.focus();
        replyInput.selectionStart = cursorPos + type.length;
        replyInput.selectionEnd = cursorPos + type.length;
      });

      emojiPanel.appendChild(emojiButton);
    });

    // Add emoji toggle button
    const emojiToggleButton = document.createElement("iconify-icon");
    emojiToggleButton.setAttribute("icon", "mdi:emoji");
    emojiToggleButton.classList.add("emoji-button");
    emojiToggleButton.addEventListener("click", () => {
      slog.info("emoji button clicked");
      if (emojiPanel.style.display === "none") {
        emojiPanel.style.display = "flex";
      } else {
        emojiPanel.style.display = "none";
      }
    });

    // create a container for beneath reply textarea
    const beneathReplyTextarea = document.createElement("section");
    beneathReplyTextarea.classList.add("beneath-reply-textarea");

    // Create a container for buttons
    const replyButtonsContainer = document.createElement("section");
    replyButtonsContainer.classList.add("reply-post-buttons");

    // Create formatting buttons (bold, italic, link, emoji)
    const boldButton = document.createElement("iconify-icon");
    boldButton.setAttribute("icon", "octicon:bold-24");
    boldButton.classList.add("bold-button");
    boldButton.setAttribute("aria-label", "Bold button");

    const italicButton = document.createElement("iconify-icon");
    italicButton.setAttribute("icon", "tabler:italic");
    italicButton.classList.add("italic-button");
    italicButton.setAttribute("aria-label", "Italic button");

    const linkButton = document.createElement("iconify-icon");
    linkButton.setAttribute("icon", "material-symbols:link");
    linkButton.classList.add("link-button");
    linkButton.setAttribute("aria-label", "Link button");

    // const createPollButton = document.createElement("iconify-icon");
    // createPollButton.setAttribute("icon", "fluent:poll-20-regular");
    // createPollButton.classList.add("create-poll-button");
    // createPollButton.setAttribute("aria-label", "Create poll button");
    // // handle create poll button click
    // createPollButton.addEventListener("click", () => {
    //   slog.info("Create poll button clicked");
    //   window.dispatchEvent(
    //     new CustomEvent("openPollCreation", { bubbles: true }),
    //   );
    // });

    // Append buttons to the container
    replyButtonsContainer.appendChild(boldButton);
    replyButtonsContainer.appendChild(italicButton);
    replyButtonsContainer.appendChild(linkButton);
    replyButtonsContainer.appendChild(emojiToggleButton);
    replyButtonsContainer.appendChild(emojiPanel);
    //replyButtonsContainer.appendChild(createPollButton);

    // Handle bold button click
    boldButton.addEventListener("click", () => {
      slog.info("Bold button clicked");
      // Logic to bold selected text
      const start = replyInput.selectionStart;
      const end = replyInput.selectionEnd;
      const text = replyInput.value;

      if (start === end) {
        const insertion = "****";
        replyInput.value = text.slice(0, start) + insertion + text.slice(end);

        // set cursor position between ** and **
        replyInput.selectionStart = start + 2;
        replyInput.selectionEnd = start + 2;
      } else {
        const selectedText = text.slice(start, end);
        const wrappedText = `**${selectedText}**`;
        replyInput.value = text.slice(0, start) + wrappedText + text.slice(end);

        // Maintain the selection of the wrapped text
        replyInput.selectionStart = start;
        replyInput.selectionEnd = end + 4; // Add 4 for the added `**` before and after
      }

      // refocus on the textarea
      replyInput.focus();
    });

    // Handle italic button click
    italicButton.addEventListener("click", () => {
      slog.info("Italic button clicked");
      // Logic to italicize selected text
      const start = replyInput.selectionStart;
      const end = replyInput.selectionEnd;
      const text = replyInput.value;

      if (start === end) {
        const insertion = "**";
        replyInput.value = text.slice(0, start) + insertion + text.slice(end);

        // set cursor position between * and *
        replyInput.selectionStart = start + 1;
        replyInput.selectionEnd = start + 1;
      } else {
        const selectedText = text.slice(start, end);
        const wrappedText = `*${selectedText}*`;
        replyInput.value = text.slice(0, start) + wrappedText + text.slice(end);

        // Maintain the selection of the wrapped text
        replyInput.selectionStart = start;
        replyInput.selectionEnd = end + 2; // Add 4 for the added `**` before and after
      }

      // refocus on the textarea
      replyInput.focus();
    });

    // Handle link button click
    linkButton.addEventListener("click", () => {
      slog.info("Link button clicked");
      linkButton.addEventListener("click", () => {
        // slog.info("Link button clicked");

        // Get the current selection and textarea content
        const start = replyInput.selectionStart;
        const end = replyInput.selectionEnd;
        const text = replyInput.value;

        const selectedText = text.slice(start, end) || "link text";
        const markdownLink = `[${selectedText}](url)`;

        // Insert markdown link format at the cursor position
        replyInput.value =
          text.slice(0, start) + markdownLink + text.slice(end);

        // Position cursor to highlight "url" for editing
        const urlStart = start + markdownLink.indexOf("url");
        const urlEnd = urlStart + 3;

        replyInput.focus();
        replyInput.selectionStart = urlStart;
        replyInput.selectionEnd = urlEnd;
      });
    });

    // create a container for send and cancel buttons
    const sendAndCancelReplyButtons = document.createElement("section");
    sendAndCancelReplyButtons.classList.add("send-and-cancel-reply-buttons");

    // create a "Cancel" button
    const cancelReplyButton = document.createElement("button");
    cancelReplyButton.textContent = "Cancel";
    cancelReplyButton.classList.add("cancel-reply-button");
    // cancelReplyButton.id = "cancelReplyButton";

    cancelReplyButton.addEventListener("click", () => {
      slog.info("Cancel button clicked");
      // logic to hide reply input and display post input
      replyInputContainer.style.display = "none";
      postInput.style.display = "flex";

      postView.style.height = "calc(100vh - 150px)";
      postContainer.style.height = "calc(100vh - 150px)";
    });

    // Create a "Send" button
    const sendReplyButton = document.createElement("button");
    sendReplyButton.textContent = "Reply";
    sendReplyButton.classList.add("send-reply-button");

    sendAndCancelReplyButtons.appendChild(cancelReplyButton);
    sendAndCancelReplyButtons.appendChild(sendReplyButton);

    beneathReplyTextarea.appendChild(replyButtonsContainer);
    beneathReplyTextarea.appendChild(sendAndCancelReplyButtons);

    // Append elements to the reply input container
    replyInputContainer.appendChild(replyInput);
    replyInputContainer.appendChild(beneathReplyTextarea);

    // Insert reply container below the parent post
    parentPost.appendChild(replyInputContainer);

    // listen for reply submission
    sendReplyButton.addEventListener("click", () => {
      // Extracting parent post ID
      const parentId = parentPost.getAttribute("data-post-id");
      // Extracting reply content
      const content = replyInput.value.trim();

      if (content.length > 0) {
        // Dispatch an event with parentId and content details
        const event = new CustomEvent("replyToPost", {
          detail: { parentId, content },
          bubbles: true,
          composed: true,
        });

        this.dispatchEvent(event);

        // Reset and hide the reply input
        replyInput.value = "";
        replyInputContainer.style.display = "none";
        postInput.style.display = "flex";

        postView.style.height = "calc(100vh - 150px)";
        postContainer.style.height = "calc(100vh - 150px)";
      }
    });

    // adds a newline character to reply input textarea if shift + enter is pressed
    replyInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.shiftKey) {
        event.preventDefault(); // Prevent the default behavior (like submitting a form)
        slog.info("shift enter clicked");
        const start = replyInput.selectionStart;
        const end = replyInput.selectionEnd;
        const text = replyInput.value;

        // Insert '\n' at the cursor position
        const insertion = "\\n";
        replyInput.value = text.slice(0, start) + insertion + text.slice(end);

        // Move the cursor to just after the inserted '\n'
        replyInput.selectionStart = replyInput.selectionEnd = start + 2;

        // Refocus the textarea to keep it active
        replyInput.focus();
      }

      // check for just "enter" key to submit post
      // Check for "Enter" (without Shift) to submit the post
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault(); // Prevent default behavior for "Enter"

        const postContent = replyInput.value.trim(); // Trim whitespace

        // Only submit if there's content
        if (postContent.length > 0) {
          // Trigger the post submission logic
          sendReplyButton.click(); // Simulate a click on the submit button

          // Clear the textarea after submission
          replyInput.value = "";
        }
      }
    });

    if (parentPost) {
      const repliesContainer = parentPost.querySelector(
        ".replies-container",
      ) as HTMLElement;
      if (repliesContainer) {
        repliesContainer.appendChild(replyContainer);
      }
    }

    // insert reply container below parent post
    parentPost.appendChild(replyContainer);

    replyInput.focus();
  }

  /**
   * Formats the content of a post by applying rich text transformations.
   *
   * This method supports various markdown-like transformations, including:
   * - **Bold text** (using **text**)
   * - *Italic text* (using *text*)
   * - Newline conversion (\n to <br>)
   * - Links [text](url)
   * - Emoji shortcuts (:smile:, :frown:, etc.)
   *
   * @param {string} content - The raw post content to be formatted.
   * @returns {string} The formatted post content as HTML.
   */
  private formatPostContent(content: string): string {
    // Replace bold text **text**x
    content = content.replace(/\*\*(.*?)\*\*/g, "<b>$1</b>");

    // Replace italic text *text*
    content = content.replace(/\*(.*?)\*/g, "<i>$1</i>");

    // Replace newline characters \n with <br> tags
    content = content.replace(/\\n/g, "<br>");

    // Replace links [text](url)
    content = content.replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      (match, text, url) => {
        // Ensure URL is fully qualified
        let validatedUrl = url.trim();
        if (
          !validatedUrl.startsWith("http://") &&
          !validatedUrl.startsWith("https://")
        ) {
          validatedUrl = `http://${validatedUrl}`;
        }
        return `<a href="${validatedUrl}" target="_blank" rel="noopener noreferrer">${text}</a>`;
      },
    );

    // Replace emoji shortcuts with corresponding icons
    const emojiMap: { [key: string]: string } = {
      ":smile:":
        '<iconify-icon icon="noto:smiling-face-with-smiling-eyes"></iconify-icon>',
      ":frown:":
        '<iconify-icon icon="noto:slightly-frowning-face"></iconify-icon>',
      ":like:": '<iconify-icon icon="noto:thumbs-up"></iconify-icon>',
      ":celebrate:": '<iconify-icon icon="noto:party-popper"></iconify-icon>',
    };

    content = content.replace(
      /:([a-z_]+):/g,
      (match) => emojiMap[match] || match,
    );

    return content;
  }
}

// Define custom element
customElements.define("post-view", PostView);
