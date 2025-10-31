/// <reference types="cypress" />

import { setupDatabase } from "./setup";

// Make absolutely sure the ".env" file has the correct database path
// for testing. This is the path that will be used to access the database
// in the tests. It should be the same as the path used in the application
// under test.
const host: string = Cypress.env("DATABASE_HOST");
const database: string = Cypress.env("DATABASE_PATH");

describe("Post Tests", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    // Open the application.
    cy.visit("/");
    cy.login("post user");
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07")
  });

  afterEach(() => {
    cy.logout();
  });

  it("should create a new post", () => {
    // Create a new post
    cy.createPost("This is a new post");

    // Confirm that the new post is visible
    cy.contains("This is a new post").should("exist");

    // Create another new post
    cy.createPost("This is another new post");

    cy.contains("This is another new post").should("exist");

    // Confirm that the first new post is still visible
    cy.contains("This is a new post").should("exist");
    cy.contains("There are reactions to this posts").should("exist");
  });

  it("should reply to a post", () => {
    // Reply to a post
    cy.getPost("This is a new post").replyToPost("This is a reply");

    // Confirm that the reply is visible
    cy.contains("This is a reply").should("exist");

    // Create another new post
    cy.createPost("This is yet another new post");

    cy.contains("This is yet another new post").should("exist");

    // Confirm that the reply is still visible
    cy.contains("This is a reply").should("exist");

    cy.contains("This is a new post").should("exist");
    cy.contains("This is another new post").should("exist");
    cy.contains("There are reactions to this posts").should("exist");
  });

  it("should reply to a reply", () => {
    // Reply to a post
    cy.getPost("This is a reply").replyToPost("Reply to reply");

    // Confirm that the reply is visible
    cy.contains("Reply to reply").should("exist");

    // Confirm that the reply is still visible
    cy.contains("This is a reply").should("exist");

    cy.contains("This is a new post").should("exist");
    cy.contains("This is another new post").should("exist");
    cy.contains("There are reactions to this posts").should("exist");
  });

  it("should react to a post", () => {
    // React to a post
    cy.getPost("This is a new post").reactToPost(":smile:");

    cy.getPost("This is a new post").countReactions(":smile:", "1");

    cy.contains("This is a new post").should("exist");
    cy.contains("This is another new post").should("exist");
    cy.contains("There are reactions to this posts").should("exist");
    cy.contains("Reply to reply").should("exist");
    cy.contains("This is a reply").should("exist");
  });

  it("should react to a reply", () => {
    // React to a post
    cy.getPost("This is a reply").reactToPost(":celebrate:");

    cy.getPost("This is a reply").countReactions(":smile:", "0");
    cy.getPost("This is a reply").countReactions(":celebrate:", "1");
  });

  it("should remove a reaction", () => {
    // Add reaction
    cy.getPost("This is another new post").reactToPost(":frown:");
    cy.getPost("This is another new post").countReactions(":smile:", "0");
    cy.getPost("This is another new post").countReactions(":frown:", "1");

    // Remove reaction
    cy.getPost("This is another new post").reactToPost(":frown:");
    cy.getPost("This is another new post").countReactions(":smile:", "0");
    cy.getPost("This is another new post").countReactions(":frown:", "0");
  });

  it("another user should react to a post", () => {

    cy.logout();
    cy.login("reactor");
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07");
    // React to a post
    cy.getPost("This is a new post").reactToPost(":like:");

    cy.getPost("This is a new post").countReactions(":like:", "1");
    cy.getPost("This is a new post").countReactions(":smile:", "1");
  });

  it("another user should react to a post", () => {

    cy.logout();
    cy.login("reactor1");
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07");
    // React to a post
    cy.getPost("This is a new post").reactToPost(":like:");

    cy.getPost("This is a new post").countReactions(":like:", "2");
    cy.getPost("This is a new post").countReactions(":smile:", "1");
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
  
  