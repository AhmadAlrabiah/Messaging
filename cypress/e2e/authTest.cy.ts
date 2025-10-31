/// <reference types="cypress" />

import { setupDatabase } from "./setup";

// Make absolutely sure the ".env" file has the correct database path
// for testing. This is the path that will be used to access the database
// in the tests. It should be the same as the path used in the application
// under test.
const host: string = Cypress.env("DATABASE_HOST");
const database: string = Cypress.env("DATABASE_PATH");
  
describe("Auth Tests", () => {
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
      cy.get(".modal").should("not.be.visible");
    });

    it("should logout", () => {

        cy.login("logout user");
  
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
  
        cy.get(".modal").should("not.be.visible");
      });
  });

