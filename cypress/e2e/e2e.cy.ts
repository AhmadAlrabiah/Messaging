/// <reference types="cypress" />

import { setupDatabase } from "./setup";

const host: string = Cypress.env("DATABASE_HOST");
const database: string = Cypress.env("DATABASE_PATH");

// Requires OwlDB to be running with the m3ssag1n8 database loaded. Requires the
// web server to be running on baseURL, as defined in cypress.config.ts.

// .env variables DATABASE_HOST, DATABASE_PATH, and AUTH_PATH are accessible as
// Cypress.env("DATABASE_HOST"), etc.

// These tests are NOT comlete.  They are simply meant to demonstrate how tests
// can use the commands you must write.  While you should pass these tests, you
// should not assume that means the features be tested are fully correct.  The
// tests do not check everything that needs to happen for each feature to be
// correct, for instance.

describe("Login/Logout Tests", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    cy.visit("/");
  });

  it("should login", () => {
    // Intercept login request
    cy.intercept(
      "POST",
      `${Cypress.env("DATABASE_HOST")}${Cypress.env("AUTH_PATH")}`
    ).as("login");

    // Login
    cy.login("login user");

    // Ensure correct login request responds before checking page for username
    cy.wait("@login").its("request.body.username").should("eq", "login user");

    // Confirm username appears on the page other than in username input
    cy.contains(":not(input)", "login user").should("exist");
  });

  it("should logout", () => {
    // Login
    cy.login("logout user");

    // Confirm username appears on the page other than in username input
    cy.contains(":not(input)", "logout user").should("exist");

    // Intercept logout request
    cy.intercept(
      "DELETE",
      `${Cypress.env("DATABASE_HOST")}${Cypress.env("AUTH_PATH")}`
    ).as("logout");

    // Logout
    cy.logout();

    // Confirm username does not appear on the page
    cy.contains("logout user").should("not.exist");

    // Confirm correct logout request was sent
    cy.wait("@logout").its("response.statusCode").should("eq", 204);
  });
});

describe("Workspaces Tests", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    cy.visit("/");
    cy.login("workspace user");
  });

  afterEach(() => {
    cy.logout();
  });

  it("should delete workspace07 workspace while opening a channel", () => {
    cy.openWorkspace("COMP 318");
    cy.openChannel("Project 1");
    cy.contains("Project 1").should("be.visible");
    cy.contains("This post should appear first").should("exist");
    // Delete New Workspace workspace
    cy.deleteWorkspace("workspace07");

    cy.contains("Project 1").should("not.be.visible");
    cy.contains("This post should appear first").should("not.be.visible");

    cy.contains(`.workspace-item[data-id="workspace07"]`).should("not.exist");
    cy.contains("COMP 318").should("exist");
  });
});

describe("Channels Tests", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    cy.visit("/");
    cy.login("channel user");
    //cy.openWorkspace("COMP 318");
    cy.openWorkspace("workspace07");
  });

  afterEach(() => {
    cy.logout();
  });


  it("should create a new channel", () => {
    // Create a new channel
    cy.createChannel("New Channel");

    // Confirm that the new channel's name is visible
    cy.contains("New Channel").should("exist");
  });

  it("delete a channel that is not currently opened", () => {
    cy.openChannel("channel07");
    // Delete New Channel channel
    cy.deleteChannel("New Channel");
    // Confirm that one of the channel's posts is visible
    cy.contains("There are reactions to this posts.").should("exist");
    cy.contains("channel-item", "New Channel").should("not.exist");
  });

  it("delete currently opened channel", () => {
    cy.openChannel("channel07a")
    cy.deleteChannel("channel07a");
    //cy.contains("This is group 7").should("not.be.visible");
    cy.contains("channel-item", "channel07a").should("not.exist");
  });
});

describe("Posts Tests", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    cy.visit("/");
    cy.login("posts user");
    //cy.openWorkspace("COMP 318");
    //cy.openChannel("Tutorials");
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07");
  });

  afterEach(() => {
    cy.logout();
  });

  it("should create a new post", () => {
    // Create a new post
    cy.createPost("This is a new post 1");

    // Confirm that the new post is visible
    cy.contains("This is a new post 1").should("exist");

    // Create another new post
    cy.createPost("This is another new post");

    // Confirm that the first new post is still visible
    cy.contains("This is a new post").should("exist");

    cy.createPost("This is a new post");
    cy.contains("This is a new post").should("exist");
  });

  it("should reply to a post", () => {
    // Reply to a post
    cy.getPost("This is a new post").replyToPost("This is a reply");

    // Confirm that the reply is visible
    cy.contains("This is a reply").should("exist");

    // Create another new post
    cy.createPost("This is yet another new post");

    // Confirm that the reply is still visible
    cy.contains("This is a reply").should("exist");
  });

  it("should reply to a reply", () => {
    // Reply to a post
    cy.getPost("This is a reply").replyToPost("Reply to reply");

    // Confirm that the reply is visible
    cy.contains("Reply to reply").should("exist");

    // Confirm that the reply is still visible
    cy.contains("This is a reply").should("exist");
  });

  it("should react to a post", () => {
    // React to a post
    cy.getPost("This is a new post").reactToPost(":smile:");

    cy.getPost("This is a new post").countReactions(":smile:", "1");
  });

  it("should react to a reply", () => {
    // React to a post
    cy.getPost("This is a reply").reactToPost(":celebrate:");

    cy.getPost("This is a reply").countReactions(":smile:", "0");
    cy.getPost("This is a reply").countReactions(":celebrate:", "1");
  });

  it("should remove a reaction", () => {
    // Remove reaction
    cy.getPost("This is a reply").reactToPost(":celebrate:");

    cy.getPost("This is a reply").countReactions(":smile:", "0");
    cy.getPost("This is a reply").countReactions(":celebrate:", "0");
  });



  it("another user should react to a post", () => {

    cy.logout();
    cy.login("reactor");
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07");
    // React to a post
    cy.getPost("This is a new post").reactToPost(":smile:");

    cy.getPost("This is a new post").countReactions(":smile:", "2");
  });

  it("another user should react to a post", () => {

    cy.logout();
    cy.login("reactor1");
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07");
    // React to a post
    cy.getPost("This is a new post").reactToPost(":smile:");

    cy.getPost("This is a new post").countReactions(":smile:", "3");
  });

});

Cypress.Commands.add(
  "countReactions",
  { prevSubject: true },
  (subject, reaction: string, count: string) => {
    // Cypress code to react to the post.
    const textToIcon = {
      ":smile:" : "noto:smiling-face-with-smiling-eyes",
      ":frown:" : "noto:slightly-frowning-face",
      ":like:" : "noto:thumbs-up",
      ":celebrate:" : "noto:party-popper"
    };
    const reactionIcon: string = textToIcon[reaction];
      cy.wrap(subject).within(() => {
        cy.get('.reactions')               
          .find('[icon]')                   
          .filter(`[icon="${reactionIcon}"]`)  
          .first()
          .as("reactionBtn");
        cy.get('@reactionBtn')
          .siblings('.reaction-count')
          .should('have.text', count);                      
      });
  }
);

