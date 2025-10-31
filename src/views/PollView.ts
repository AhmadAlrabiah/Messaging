import { slog } from "../slog";

/**
 * @class PollView
 * Custom element that renders the poll creation modal.
 * Displays a UI that allows a user to create a custom poll.
 */
export class PollView extends HTMLElement {
  constructor() {
    super();
    slog.info("PollView Initializing");
    const shadow = this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        .poll-modal {
          display: none; 
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(0, 0, 0, 0.6);
          justify-content: center;
          align-items: center;
          z-index: 1000;
        }

        .poll-container {
            background-color: #f8f4f4;
            padding: 2rem;
            border-radius: 8px;
            box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.2);
            max-width: 600px;
            width: 100%;
            overflow-y: auto;
            max-height: 80vh;
            position: relative;
            display: flex;
            flex-direction: column;
        }

        .poll-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .poll-title {
            font-size: 20px;
            margin-bottom: 1rem;
            color: #302c4c;
        }

        .question-title, .answer-title {
            padding-bottom: 4px;
            color: #302c4c;
            font-size: 15px;
        }

        .question-inputs-section {
            display: flex;
            flex-direction: column;
        }

        .question-input, .answer-input-one, .answer-input-two {
            resize: none;
            border-radius: 8px;
            background-color: white;
            margin-bottom: 8px;
            font-family: Arial;
            align-items: center;
            justify-content: flex-start;
            padding-left: 8px;
            padding-top: 8px;
            height: 20px;
            border: 2px solid #aaa;
        }

        .input-error {
            border-color: #f84c4c;
            background-color: #ffe6e6;
        }

        .answer-inputs {
            display: flex;
            flex-direction: column;
        }

        .question-section, .answer-section {
            margin-top: 10px;
        }
        .close-poll-button:hover {
          color: #e0e0e0;
        }

        .close-poll-button {
          cursor: pointer;
          font-size: 2rem;
          color: #666;
          font-weight: bold;
          transition: color 0.3s;
        }

        .send-poll-button {
          background-color: #302c4c;
          color: white;
          border-radius: 8px;
          border: none;
          padding: 8px;
          transition: background-color: 0.3s;
          margin-top: 1.5rem;
          margin-bottom: 0.5rem;
          align-self: flex-end;
        }

        .send-poll-button:hover {
            background-color: #f84c4c;
            cursor: pointer;
        }

        hr {
            border: none; /* Remove default border styling */
            border-top: 1px solid #ccc; /* Add a visible line */
            margin: 1rem 0; /* Add vertical spacing */
            width: 100%; /* Ensure it spans the container width */
        }

      </style>

      <section class="poll-modal">
        <section class="poll-container">
        <section class="poll-header">
          <h1 class="poll-title">New Poll</h1>
          <section class="close-poll-button">&times;</section>
        </section>
        <hr>
          <section class="question-section">
            <section class="question-title"><b>Question</b></section>
            <section class="question-inputs-section">
            <textarea class="question-input" placeholder="Ask your poll question here..."></textarea>
            </section>
            </section>
          <section class="answer-section">
            <section class="answer-title"><b>Answers</b></section>
            <section class="answer-inputs">
                <textarea class="answer-input-one" placeholder="Answer 1"></textarea>
                <textarea class="answer-input-two" placeholder="Answer 2"></textarea>
            </section>
          </section>
          <button class="send-poll-button">Send Poll</button>
        </section>
      </section>
    `;

    // Close button functionality
    const closePollButton = shadow.querySelector(
      ".close-poll-button",
    ) as HTMLButtonElement;
    closePollButton.addEventListener("click", () => this.hidePollModal());

    // add poll button functionality
    const sendPollButton = shadow.querySelector(
      ".send-poll-button",
    ) as HTMLButtonElement;
    sendPollButton.addEventListener("click", () => this.handleSendPoll());

    // Listen for the openPollCreation event
    window.addEventListener("openPollCreation", () => {
      slog.info("made it to PollView.ts");
      this.showPollModal();
    });
  }

  /**
   * Shows the poll modal.
   */
  showPollModal() {
    const pollModal = this.shadowRoot?.querySelector(
      ".poll-modal",
    ) as HTMLElement;
    if (pollModal) {
      pollModal.style.display = "flex";
    }
  }

  /**
   * Hides the poll modal.
   */
  hidePollModal() {
    const pollModal = this.shadowRoot?.querySelector(
      ".poll-modal",
    ) as HTMLElement;
    pollModal.style.display = "none";
  }

  /**
   * Closes the poll modal and posts a formatted poll
   */
  handleSendPoll() {
    const questionInput = this.shadowRoot?.querySelector(
      ".question-input",
    ) as HTMLTextAreaElement;
    const answerInputOne = this.shadowRoot?.querySelector(
      ".answer-input-one",
    ) as HTMLTextAreaElement;
    const answerInputTwo = this.shadowRoot?.querySelector(
      ".answer-input-two",
    ) as HTMLTextAreaElement;

    // Get trimmed values from the inputs
    const pollQuestion = questionInput.value.trim();
    const answerOne = answerInputOne.value.trim();
    const answerTwo = answerInputTwo.value.trim();

    if (!pollQuestion) {
      questionInput.classList.add("input-error");
    } else {
      questionInput.classList.remove("input-error");
    }

    if (!answerOne) {
      answerInputOne.classList.add("input-error");
    } else {
      answerInputOne.classList.remove("input-error");
    }

    if (!answerTwo) {
      answerInputTwo.classList.add("input-error");
    } else {
      answerInputTwo.classList.remove("input-error");
    }

    if (!pollQuestion || !answerOne || !answerTwo) {
      return; // Exit early if validation fails
    }

    // Check if any input is empty
    if (!pollQuestion || !answerOne || !answerTwo) {
      return;
    }

    // If validation passes, hide the modal and handle poll submission logic
    questionInput.value = "";
    answerInputOne.value = "";
    answerInputTwo.value = "";

    this.hidePollModal();

    // Dispatch an event with the poll data
    this.dispatchEvent(
      new CustomEvent("createPoll", {
        detail: { question: pollQuestion, choices: [answerOne, answerTwo] },
        bubbles: true,
        composed: true,
      }),
    );
    slog.info("Poll created with:", [pollQuestion, [answerOne, answerTwo]]);
  }
}

// Define the custom element
customElements.define("poll-view", PollView);
