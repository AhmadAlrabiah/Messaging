/// <reference types="cypress" />

import { setupDatabase } from "./setup";

// Make absolutely sure the ".env" file has the correct database path
// for testing. This is the path that will be used to access the database
// in the tests. It should be the same as the path used in the application
// under test.
const host: string = Cypress.env("DATABASE_HOST");
const database: string = Cypress.env("DATABASE_PATH");

describe("Channel Tests", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    // Open the application.
    cy.visit("/");
    cy.login("channel user");
  });

  afterEach(() => {
    cy.logout();
  });

  it("should select Project 1 channel", () => {
    // Open COMP 318 workspace
    cy.openWorkspace("COMP 318");
    cy.openChannel("Project 1");

    // Confirm that the channel's name is visible
    cy.contains("Project 1").should("exist");
    cy.contains("This post should appear first").should("exist");
    cy.contains("This post should appear second").should("exist");
    cy.contains("This post should appear third").should("exist");
    cy.contains("This post should appear as a reply to the second post").should("exist");
  });

  it("should select Project 2 channel", () => {
    // Open COMP 318 workspace
    cy.openWorkspace("COMP 318");
    cy.openChannel("Project 2");

    // Confirm that the channel's name is visible
    cy.contains("Project 2").should("exist");
  });

  it("should select Tutorials channel", () => {
    // Open COMP 318 workspace
    cy.openWorkspace("COMP 318");
    cy.openChannel("Tutorials");

    // Confirm that the channel's name is visible
    cy.contains("Tutorials").should("exist");
    cy.contains("No response?").should("exist");
  });

  it("should select Test Channel channel", () => {
    // Open Messaging workspace
    cy.openWorkspace("Messaging");
    cy.openChannel("Test Channel");

    // Confirm that the channel's name is visible
    cy.contains("Test Channel").should("exist");
  });

  it("should select channel07 channel", () => {
    // Open workspace07 workspace
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07");

    // Confirm that the channel's name is visible
    cy.contains("channel07").should("exist");
    cy.contains("There are reactions to this posts").should("exist");
  });

  it("should select channel07a channel", () => {
    // Open workspace07 workspace
    cy.openWorkspace("workspace07");
    cy.openChannel("channel07a");

    // Confirm that the channel's name is visible
    cy.contains("channel07a").should("exist");
    cy.contains("This is group 7").should("exist");
  });

  it("should create new channels", () => {
    cy.openWorkspace("workspace07");
    // Create a new channel
    cy.createChannel("New Channel 1");

    // Confirm that the new channel's name is visible
    cy.contains("New Channel 1").should("exist");

    // Create a new channel
    cy.createChannel("New Channel 2");

    // Confirm that the new channel's name is visible
    cy.contains("New Channel 2").should("exist");

    // Create a new channel
    cy.createChannel("New Channel 3");

    // Confirm that the new channel's name is visible
    cy.contains("New Channel 3").should("exist");
  });

  it("should not create a new channel, duplicate name", () => {
    cy.openWorkspace("workspace07");
    cy.createChannel("channel07");
    cy.contains(".toast-item", "channel07").should("exist");
    cy.contains(".toast-item", "channel07").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "channel07").should("not.exist");

    cy.createChannel("channel07a");
    cy.contains(".toast-item", "channel07a").should("exist");
    cy.contains(".toast-item", "channel07a").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "channel07a").should("not.exist");

    cy.createChannel("New Channel 1");
    cy.contains(".toast-item", "New Channel 1").should("exist");
    cy.contains(".toast-item", "New Channel 1").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "New Channel 1").should("not.exist");
  });


  it("should delete a channel", () => {
    cy.openWorkspace("workspace07");
    cy.deleteChannel("New Channel 1");
    cy.get(`.channel-item[data-id="New Channel 1"]`).should("not.exist");
    cy.contains("channel07").should("exist");
    cy.contains("channel07a").should("exist");
    cy.contains("New Channel 2").should("exist");
    cy.contains("New Channel 3").should("exist");

    cy.deleteChannel("New Channel 2");
    cy.get(`.channel-item[data-id="New Channel 2"]`).should("not.exist");
    cy.contains("channel07").should("exist");
    cy.contains("channel07a").should("exist");
    cy.contains("New Channel 3").should("exist");
  });

});
  
  
  
  