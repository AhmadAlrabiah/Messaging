/// <reference types="cypress" />

import { setupDatabase } from "./setup";

// Make absolutely sure the ".env" file has the correct database path
// for testing. This is the path that will be used to access the database
// in the tests. It should be the same as the path used in the application
// under test.
const host: string = Cypress.env("DATABASE_HOST");
const database: string = Cypress.env("DATABASE_PATH");

describe("Workspaces Test", () => {
  before(() => {
    // Setup the database once before all tests in this describe block.
    setupDatabase(host, database);
  });

  beforeEach(() => {
    // Open the application.
    cy.visit("/");
    cy.login("workspace user");
  });

  afterEach(() => {
    cy.logout();
  });

  it("should select COMP 318 workspace", () => {
    // Open COMP 318 workspace
    cy.openWorkspace("COMP 318");

    // Confirm that the workspace's name is visible
    cy.contains("COMP 318").should("exist");
    cy.contains("Project 1").should("exist");
    cy.contains("Project 2").should("exist");
    cy.contains("Tutorials").should("exist");
  });

  it("should select Messaging workspace", () => {
    // Open Messaging workspace
    cy.openWorkspace("Messaging");

    // Confirm that the workspace's name is visible
    cy.contains("Messaging").should("exist");
    cy.contains("Test Channel").should("exist");
  });

  it("should select COMP 321 workspace", () => {
    // Open workspace07 workspace
    cy.openWorkspace("COMP 321");

    // Confirm that the workspace's name is visible
    cy.contains("COMP 321").should("exist");
  });

  it("should select workspace07 workspace", () => {
    // Open workspace07 workspace
    cy.openWorkspace("workspace07");

    // Confirm that the workspace's name is visible
    cy.contains("workspace07").should("exist");
    cy.contains("channel07").should("exist");
    cy.contains("channel07a").should("exist");
  });

  it("should create a new workspace", () => {
    // Create a new workspace
    cy.createWorkspace("New Workspace 1");

    // Confirm that the new workspace's name is visible
    cy.contains("New Workspace 1").should("exist");
    cy.get(".workspace-container").should("not.be.visible");
  });

  it("should create a new workspace", () => {
    // Create a new workspace
    cy.createWorkspace("New Workspace 2");

    // Confirm that the new workspace's name is visible
    cy.contains("New Workspace 2").should("exist");
    cy.get(".workspace-container").should("not.be.visible");
  });

  it("should create a new workspace", () => {
    // Create a new workspace
    cy.createWorkspace("New Workspace 3");

    // Confirm that the new workspace's name is visible
    cy.contains("New Workspace 3").should("exist");
    cy.get(".workspace-container").should("not.be.visible");
  });

  it("should not create a new workspace, duplicate name", () => {
    // Create a new workspace
    cy.createWorkspace("COMP 318");
    cy.contains(".toast-item", "COMP 318").should("exist");
    cy.get(".workspace-container").should("be.visible");
    cy.contains(".toast-item", "COMP 318").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "COMP 318").should("not.exist");
  });

  it("should not create a new workspace, duplicate name", () => {
    // Create a new workspace
    cy.createWorkspace("COMP 321");
    cy.contains(".toast-item", "COMP 321").should("exist");
    cy.get(".workspace-container").should("be.visible");
    cy.contains(".toast-item", "COMP 321").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "COMP 321").should("not.exist");
  });

  it("should not create a new workspace, duplicate name", () => {
    // Create a new workspace
    cy.createWorkspace("Messaging");
    cy.contains(".toast-item", "Messaging").should("exist");
    cy.get(".workspace-container").should("be.visible");
    cy.contains(".toast-item", "Messaging").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "Messaging").should("not.exist");
  });

  it("should not create a new workspace, duplicate name", () => {
    // Create a new workspace
    cy.createWorkspace("New Workspace 1");
    cy.contains(".toast-item", "New Workspace 1").should("exist");
    cy.get(".workspace-container").should("be.visible");
    cy.contains(".toast-item", "New Workspace 1").get(".dismiss-toast-button").click();
    cy.contains(".toast-item", "New Workspace 1").should("not.exist");
  });

  it("should delete New Workspace 1 workspace", () => {
    // Delete New Workspace 1 workspace
    cy.deleteWorkspace("New Workspace 1");

    cy.get(`.workspace-item[data-id="New Workspace 1"]`).should("not.exist");
    cy.contains("COMP 318").should("exist");
    cy.contains("COMP 321").should("exist");
    cy.contains("Messaging").should("exist");
    cy.contains("workspace07").should("exist");
    cy.contains("New Workspace 2").should("exist");
    cy.contains("New Workspace 3").should("exist");
  });

  it("should delete New Workspace 2 workspace", () => {
    // Delete New Workspace 1 workspace
    cy.deleteWorkspace("New Workspace 2");

    cy.get(`.workspace-item[data-id="New Workspace 1"]`).should("not.exist");
    cy.get(`.workspace-item[data-id="New Workspace 2"]`).should("not.exist");
    cy.contains("COMP 318").should("exist");
    cy.contains("COMP 321").should("exist");
    cy.contains("Messaging").should("exist");
    cy.contains("workspace07").should("exist");
    cy.contains("New Workspace 3").should("exist");
  });

});
  
  // describe("Selecting Workspaces Tests", () => {
  //   beforeEach(() => {
  //     cy.visit("/");
  //     cy.login("workspace selector");
  //   });

  //   afterEach(() => {
  //     cy.logout();
  //   });
  
  //   it("should select COMP 318 workspace", () => {
  //     // Open COMP 318 workspace
  //     cy.openWorkspace("COMP 318");
  
  //     // Confirm that the workspace's name is visible
  //     cy.contains("COMP 318").should("exist");
  //     cy.contains("Project 1").should("exist");
  //     cy.contains("Project 2").should("exist");
  //     cy.contains("Tutorials").should("exist");
  //   });
  
  //   it("should select Messaging workspace", () => {
  //     // Open Messaging workspace
  //     cy.openWorkspace("Messaging");
  
  //     // Confirm that the workspace's name is visible
  //     cy.contains("Messaging").should("exist");
  //     cy.contains("Test Channel").should("exist");
  //   });

  //   it("should select COMP 321 workspace", () => {
  //     // Open workspace07 workspace
  //     cy.openWorkspace("COMP 321");
  
  //     // Confirm that the workspace's name is visible
  //     cy.contains("COMP 321").should("exist");
  //   });
  
  //   it("should select workspace07 workspace", () => {
  //       // Open workspace07 workspace
  //       cy.openWorkspace("workspace07");
    
  //       // Confirm that the workspace's name is visible
  //       cy.contains("workspace07").should("exist");
  //       cy.contains("channel07").should("exist");
  //       cy.contains("channel07a").should("exist");
  //     });

  // });

  // describe("Creating Workspaces Tests", () => {
  //   beforeEach(() => {
  //     cy.visit("/");
  //     cy.login("workspace creator");
  //   });

  //   afterEach(() => {
  //     cy.logout();
  //   });
  
  //   it("should create a new workspace", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("New Workspace 1");
  
  //     // Confirm that the new workspace's name is visible
  //     cy.contains("New Workspace 1").should("exist");
  //     cy.get(".workspace-container").should("not.be.visible");
  //   });
  
  //   it("should create a new workspace", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("New Workspace 2");
  
  //     // Confirm that the new workspace's name is visible
  //     cy.contains("New Workspace 2").should("exist");
  //     cy.get(".workspace-container").should("not.be.visible");
  //   });

  //   it("should create a new workspace", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("New Workspace 3");
  
  //     // Confirm that the new workspace's name is visible
  //     cy.contains("New Workspace 3").should("exist");
  //     cy.get(".workspace-container").should("not.be.visible");
  //   });

  //   it("should not create a new workspace, duplicate name", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("COMP 318");
  //     cy.contains(".toast-item", "COMP 318").should("exist");
  //     cy.get(".workspace-container").should("be.visible");
  //     cy.contains(".toast-item", "COMP 318").get(".dismiss-toast-button").click();
  //     cy.contains(".toast-item", "COMP 318").should("not.exist");
  //   });

  //   it("should not create a new workspace, duplicate name", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("COMP 321");
  //     cy.contains(".toast-item", "COMP 321").should("exist");
  //     cy.get(".workspace-container").should("be.visible");
  //     cy.contains(".toast-item", "COMP 321").get(".dismiss-toast-button").click();
  //     cy.contains(".toast-item", "COMP 321").should("not.exist");
  //   });

  //   it("should not create a new workspace, duplicate name", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("Messaging");
  //     cy.contains(".toast-item", "Messaging").should("exist");
  //     cy.get(".workspace-container").should("be.visible");
  //     cy.contains(".toast-item", "Messaging").get(".dismiss-toast-button").click();
  //     cy.contains(".toast-item", "Messaging").should("not.exist");
  //   });
  
  //   it("should not create a new workspace, duplicate name", () => {
  //     // Create a new workspace
  //     cy.createWorkspace("New Workspace 1");
  //     cy.contains(".toast-item", "New Workspace 1").should("exist");
  //     cy.get(".workspace-container").should("be.visible");
  //     cy.contains(".toast-item", "New Workspace 1").get(".dismiss-toast-button").click();
  //     cy.contains(".toast-item", "New Workspace 1").should("not.exist");
  //   });

  // });

  // describe("Deleting Workspaces Tests", () => {
  //   beforeEach(() => {
  //     cy.visit("/");
  //     cy.login("workspace deleter");
  //   });

  //   afterEach(() => {
  //     cy.logout();
  //   });
  
  //   it("should delete New Workspace 1 workspace", () => {
  //     // Delete New Workspace 1 workspace
  //     cy.deleteWorkspace("New Workspace 1");
  
  //     cy.get(`.workspace-item[data-id="New Workspace 1"]`).should("not.exist");
  //     cy.contains("COMP 318").should("exist");
  //     cy.contains("COMP 321").should("exist");
  //     cy.contains("Messaging").should("exist");
  //     cy.contains("workspace07").should("exist");
  //     cy.contains("New Workspace 2").should("exist");
  //     cy.contains("New Workspace 3").should("exist");
  //   });

  //   it("should delete New Workspace 2 workspace", () => {
  //     // Delete New Workspace 1 workspace
  //     cy.deleteWorkspace("New Workspace 2");
  
  //     cy.get(`.workspace-item[data-id="New Workspace 1"]`).should("not.exist");
  //     cy.get(`.workspace-item[data-id="New Workspace 2"]`).should("not.exist");
  //     cy.contains("COMP 318").should("exist");
  //     cy.contains("COMP 321").should("exist");
  //     cy.contains("Messaging").should("exist");
  //     cy.contains("workspace07").should("exist");
  //     cy.contains("New Workspace 3").should("exist");

  //     cy.deleteWorkspace("New Workspace 2");
  //     cy.contains(".toast-item", "New Workspace 2").should("exist");
  //     cy.get(`.workspace-item[data-id="New Workspace 1"]`).should("not.exist");
  //     cy.get(`.workspace-item[data-id="New Workspace 2"]`).should("not.exist");
  //     cy.contains("COMP 318").should("exist");
  //     cy.contains("COMP 321").should("exist");
  //     cy.contains("Messaging").should("exist");
  //     cy.contains("workspace07").should("exist");
  //     cy.contains("New Workspace 3").should("exist");
  //     cy.contains(".toast-item", "New Workspace 2").get(".dismiss-toast-button").click();
  //     cy.contains(".toast-item", "New Workspace 2").should("not.exist");
  //   });
  // });
  
  
  
  