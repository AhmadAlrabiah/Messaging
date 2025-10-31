/// <reference types="cypress" />

export function setupDatabase(host: string, database: string): void {
    // Remove the trailing slash.
    const dburl = host + database.slice(0, -1);
  
    // Delete entire database in case it was modified in previous tests.
    // Allow this to fail, as the database might not exist yet.
    cy.request({
      method: "DELETE",
      url: dburl,
      headers: {
        Authorization: "Bearer user1token",
      },
      failOnStatusCode: false,
    });
  
    cy.request({
      method: "PUT",
      url: dburl,
      headers: {
        Authorization: "Bearer user1token",
      },
    });
  
    cy.request({
      method: "PUT",
      url: `${dburl}/COMP 318`,
      headers: {
        Authorization: "Bearer user1token",
      },
      body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 321`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/Messaging`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/workspace07`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 321/channels/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/Messaging/channels/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/workspace07/channels/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 1`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 2`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Tutorials`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 1/posts/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 1/posts/post1`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {
            msg: "This post should appear first",
        },
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 1/posts/post2`,
        headers: {
            Authorization: "Bearer user2token",
        },
        body: {
            msg: "This post should appear second",
        },
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 1/posts/post3`,
        headers: {
            Authorization: "Bearer user3token",
        },
        body: {
            msg: "This post should appear third",
        },
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 1/posts/reply`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {
            msg: "This post should appear as a reply to the second post. It should be between the second and third posts.",
            parent: `${dburl}/COMP 318/channels/Project 1/posts/post2`,
        },
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Project 2/posts/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Tutorials/posts/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/COMP 318/channels/Tutorials/posts/post`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {
            msg: "No response?",
        },
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/Messaging/channels/Test Channel`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/Messaging/channels/Test Channel/posts/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/workspace07/channels/channel07`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/workspace07/channels/channel07/posts/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "POST",
        url: `${dburl}/workspace07/channels/channel07/posts/`,
        headers: {
          Authorization: "Bearer user1token",
        },
        body: {
          msg: "There are reactions to this posts.",
        },
      });

    cy.request({
        method: "PUT",
        url: `${dburl}/workspace07/channels/channel07a`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });

    cy.request({
        method: "PUT",
        url: `${dburl}/workspace07/channels/channel07a/posts/`,
        headers: {
            Authorization: "Bearer user1token",
        },
        body: {},
    });
  
    cy.request({
      method: "POST",
      url: `${dburl}/workspace07/channels/channel07a/posts/`,
      headers: {
        Authorization: "Bearer user1token",
      },
      body: {
        msg: "This is group 7.",
      },
    });
  }
  