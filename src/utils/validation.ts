/**
 * Manages JSON schema validation,
 * using AJV to ensure daata validity before processing.
 */

import Ajv from "ajv";
import {
  FromSchema,
  wrapCompilerAsTypeGuard,
  $Compiler,
  JSONSchema,
} from "json-schema-to-ts";

// create an Ajv instance to use for validation (only need to do this once)
const ajv = new Ajv();

// create a "compile" function using AJV that can be used to validate data against a JSON Schema
const $compile: $Compiler = (schema) => ajv.compile(schema);
const compile = wrapCompilerAsTypeGuard($compile);

// define schemas

//array schema
export const ArrayAnySchema = {
  type: "array",
  items: {},
} as const satisfies JSONSchema;

// post schema
export const PostSchema = {
  type: "object",
  properties: {
    path: {
      type: "string",
      pattern: "^/.+/channels/.+/posts/.+$", // Generic path pattern for dynamic prefixes
      description:
        "The document path of the post, including app, channel, and post identifiers",
    },
    doc: {
      type: "object",
      properties: {
        msg: {
          type: "string",
          minLength: 1, // Ensure non-empty message content
          description: "The content of the post",
        },
        parent: {
          type: "string",
          pattern: "^$|^(/.*|.+/channels/.+/posts/.+)$",
          description:
            "The document path of the parent post, or an empty string for top-level posts",
        },
        reactions: {
          type: "object",
          additionalProperties: {
            type: "array",
            items: { type: "string" }, // Usernames must be strings
          },
          default: {},
          description:
            "Maps reaction names to arrays of usernames that selected those reactions",
        },
        extensions: {
          type: "object",
          additionalProperties: true, // Allow arbitrary properties for extensions
          description:
            "An object for extension-specific data, with one property per extension",
        },
      },
      required: ["msg"], // Only "msg" is required in the `doc`
      additionalProperties: false, // Disallow properties not explicitly defined
    },
    meta: {
      type: "object",
      properties: {
        createdBy: {
          type: "string",
          minLength: 1,
          description: "The user who created the post",
        },
        createdAt: {
          type: "number",
          minimum: 0,
          description:
            "The timestamp (in milliseconds) when the post was created",
        },
        lastModifiedBy: {
          type: "string",
          minLength: 1,
          description: "The user who last modified the post",
        },
        lastModifiedAt: {
          type: "number",
          minimum: 0,
          description:
            "The timestamp (in milliseconds) when the post was last modified",
        },
      },
      required: ["createdBy", "createdAt", "lastModifiedBy", "lastModifiedAt"],
      additionalProperties: false, // Prevent extra fields in metadata
      description: "Metadata about the post, such as creator and timestamps",
    },
  },
  required: ["path", "doc", "meta"], // Require all three top-level properties
  additionalProperties: false, // Disallow extra properties at the top level
} as const satisfies JSONSchema;

// channel schema
export const ChannelSchema = {
  type: "object",
  properties: {
    path: {
      type: "string",
      pattern: "^/.+/channels/.+$", // Generic path pattern for dynamic prefixes
      description:
        "The document path of the channel, including database and channel identifiers",
    },
    doc: {
      type: "object",
      description: "The channel document, which may include extensions",
      additionalProperties: true, // Allow additional properties for extensions
    },
    meta: {
      type: "object",
      properties: {
        createdBy: {
          type: "string",
          minLength: 1,
          description: "The user who created the channel",
        },
        createdAt: {
          type: "number",
          minimum: 0,
          description:
            "The timestamp (in milliseconds) when the channel was created",
        },
        lastModifiedBy: {
          type: "string",
          minLength: 1,
          description: "The user who last modified the channl",
        },
        lastModifiedAt: {
          type: "number",
          minimum: 0,
          description:
            "The timestamp (in milliseconds) when the channel was last modified",
        },
      },
      required: ["createdBy", "createdAt", "lastModifiedBy", "lastModifiedAt"],
      additionalProperties: false, // Prevent extra fields in metadata
      description: "Metadata about the channel, such as creator and timestamps",
    },
  },
  required: ["path", "doc", "meta"], // Require all three top-level properties
  additionalProperties: false, // Disallow extra properties at the top level
} as const satisfies JSONSchema;

// workspace schema
export const WorkspaceSchema = {
  type: "object",
  properties: {
    path: {
      type: "string",
      pattern: "^/.+$", // Generic path pattern for dynamic prefixes
      description:
        "The document path of the workspace, including database identifier",
    },
    doc: {
      type: "object",
      description: "The workspace document, which may include extensions",
      additionalProperties: true, // Allow additional properties for extensions
    },
    meta: {
      type: "object",
      properties: {
        createdBy: {
          type: "string",
          minLength: 1,
          description: "The user who created the workspace",
        },
        createdAt: {
          type: "number",
          minimum: 0,
          description:
            "The timestamp (in milliseconds) when the workspace was created",
        },
        lastModifiedBy: {
          type: "string",
          minLength: 1,
          description: "The user who last modified the workspace",
        },
        lastModifiedAt: {
          type: "number",
          minimum: 0,
          description:
            "The timestamp (in milliseconds) when the workspace was last modified",
        },
      },
      required: ["createdBy", "createdAt", "lastModifiedBy", "lastModifiedAt"],
      additionalProperties: false, // Prevent extra fields in metadata
      description:
        "Metadata about the workspace, such as creator and timestamps",
    },
  },
  required: ["path", "doc", "meta"], // Require all three top-level properties
  additionalProperties: false, // Disallow extra properties at the top level
} as const satisfies JSONSchema;

export const WorkspaceCreationSchema = {
  type: "object",
  properties: {
    uri: {
      type: "string",
      description: "The URI of the created resource",
      pattern: "^/v1/.+/.+$",
    },
  },
  required: ["uri"],
  additionalProperties: false,
} as const satisfies JSONSchema;

export const ChannelsCollectionCreationSchema = {
  type: "object",
  properties: {
    uri: {
      type: "string",
      description: "The URI of the created resource",
      pattern: "^/v1/.+/.+/channels/",
    },
  },
  required: ["uri"],
  additionalProperties: false,
} as const satisfies JSONSchema;

export const ChannelCreationSchema = {
  type: "object",
  properties: {
    uri: {
      type: "string",
      description: "The URI of the created resource",
      pattern: "^/v1/.+/.+/channels/.+$",
    },
  },
  required: ["uri"],
  additionalProperties: false,
} as const satisfies JSONSchema;

export const PostsCollectionCreationSchema = {
  type: "object",
  properties: {
    uri: {
      type: "string",
      description: "The URI of the created resource",
      pattern: "^/v1/.+/.+/channels/.+/posts/",
    },
  },
  required: ["uri"],
  additionalProperties: false,
} as const satisfies JSONSchema;

export const PostCreationSchema = {
  type: "object",
  properties: {
    uri: {
      type: "string",
      description: "The URI of the created resource",
      pattern: "^/v1/.+/.+/channels/.+/posts/.+$",
    },
  },
  required: ["uri"],
  additionalProperties: false,
} as const satisfies JSONSchema;

export const PatchResultSchema = {
  type: "object",
  properties: {
    uri: {
      type: "string",
      description: "URI of the resource",
    },
    patchFailed: {
      type: "boolean",
      description: "True if the patch could not be applied",
    },
    message: {
      type: "string",
      description: "Message explaining why the document was not patched",
    },
  },
  required: ["uri", "patchFailed", "message"],
  additionalProperties: false,
  description: "Schema for patch result",
} as const satisfies JSONSchema;

export const AuthDataSchema = {
  type: "object",
  properties: {
    token: {
      type: "string",
      description: "Bearer token.",
    },
  },
  required: ["token"],
  additionalProperties: false,
} as const satisfies JSONSchema;

// generate TypeScript types
export type Post = FromSchema<typeof PostSchema>;
export type Channel = FromSchema<typeof ChannelSchema>;
export type Workspace = FromSchema<typeof WorkspaceSchema>;
export type ArrayAny = FromSchema<typeof ArrayAnySchema>;
export type WorkspaceCreation = FromSchema<typeof WorkspaceCreationSchema>;
export type ChannelsCollectionCreation = FromSchema<
  typeof ChannelsCollectionCreationSchema
>;
export type ChannelCreation = FromSchema<typeof ChannelCreationSchema>;
export type PostsCollectionCreation = FromSchema<
  typeof PostsCollectionCreationSchema
>;
export type PostCreation = FromSchema<typeof PostCreationSchema>;
export type PatchResult = FromSchema<typeof PatchResultSchema>;
export type AuthData = FromSchema<typeof AuthDataSchema>;

// create and export validators that return true if their arguments conforms to specified schema and false otherwise
export const isPost = compile(PostSchema);
export const isChannel = compile(ChannelSchema);
export const isWorkspace = compile(WorkspaceSchema);
export const isArrayAny = compile(ArrayAnySchema);
export const isWorkspaceCreation = compile(WorkspaceCreationSchema);
export const isChannelsCollectionCreation = compile(
  ChannelsCollectionCreationSchema,
);
export const isChannelCreation = compile(ChannelCreationSchema);
export const isPostsCollectionCreation = compile(PostsCollectionCreationSchema);
export const isPostCreation = compile(PostCreationSchema);
export const isPatchResult = compile(PatchResultSchema);
export const isAuthData = compile(AuthDataSchema);
