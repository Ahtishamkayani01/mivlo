// OpenAPI 3 description of the REST API, rendered by swagger-ui-express at /api/docs.
// When you add/change a route, update its entry in `paths` below.

import {
  BIO_MAX,
  CAPTION_MAX,
  COMMENT_MAX,
  IMAGE_MAX_MB,
  MEDIA_MAX_FILES,
  NAME_MAX,
  PAGE_DEFAULT,
  PAGE_MAX,
  PASSWORD_MAX,
  PASSWORD_MIN,
  SEARCH_QUERY_MAX,
  SHARE_MESSAGE_MAX,
  VIDEO_MAX_MB,
} from "../constants/message";

// ---------- small helpers so each route stays short ----------
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

// a JSON response with a schema
const json = (description: string, schema: object) => ({
  description,
  content: { "application/json": { schema } },
});

// an error response: always { message }
const err = (description: string) => json(description, ref("Error"));

// a JSON request body
const body = (schema: object) => ({
  required: true,
  content: { "application/json": { schema } },
});

// routes behind requireAuth need the JWT
const secured = [{ bearerAuth: [] }];
const unauthorized = err("Missing or invalid token");
const serverError = err("Server error");

// ?limit=&cursor= for every paginated list (see src/utils/pagination.ts)
const pageParams = [
  {
    name: "limit",
    in: "query",
    required: false,
    description: `How many items per page (default ${PAGE_DEFAULT}, max ${PAGE_MAX})`,
    schema: { type: "integer", minimum: 1, maximum: PAGE_MAX, default: PAGE_DEFAULT },
  },
  {
    name: "cursor",
    in: "query",
    required: false,
    description: "Leave empty for the first page. For the next page, paste `nextCursor` from the previous response.",
    schema: { type: "string" },
  },
];
// ---------- URL params: say clearly WHICH id goes in the URL ----------
const pathId = (name: string, description: string) => ({
  name,
  in: "path",
  required: true,
  description,
  schema: { type: "string", format: "uuid" },
});
const postIdParam = pathId(
  "postId",
  "**POST id**: the `id` of a POST (not a user id). Copy it from `post.id` in: create post, feed, a profile's post list, or `post.id` inside a share.",
);
// GET /api/posts/{postId} only: accepts the uuid OR the 8-char short code from a share link
const postIdOrCodeParam = {
  name: "postId",
  in: "path",
  required: true,
  description:
    "**POST id OR short code**: either the post's `id` (uuid) or its 8-char `shortCode` (the part after `/p/` in a share link, e.g. `aZ3k9Qx2`).",
  schema: { type: "string" },
};
const commentIdParam = pathId(
  "commentId",
  "**COMMENT id**: the `id` of a COMMENT (not the post id, not a user id). Copy it from `comments[].id` in `GET /api/posts/{postId}/comments`, or `comment.id` from create comment.",
);
const shareIdParam = pathId(
  "shareId",
  "**SHARE id**: the `id` of a SHARE (not the post id, not a user id). Copy it from `shares[].id` in `GET /api/shares/sent`, or `share.id` from share post.",
);
// routes that use a USERNAME in the URL (not an id)
const usernameParam = (example: string) => ({
  name: "username",
  in: "path",
  required: true,
  description: "**USERNAME** of the user (e.g. `sara`), NOT their user id. Any case, it is lowercased.",
  schema: { type: "string", example },
});

const nextCursor = {
  type: "string",
  nullable: true,
  example: "9b2f6c1e-4a7d-4e2b-8c3f-0d1e2f3a4b5c",
  description: "Send this as `cursor` to get the next page. `null` = no more pages.",
};
const pageNote =
  " **Paginated:** send `limit`, then pass `nextCursor` back as `cursor` until it is `null`. `count` is the TOTAL, not the page size.";

// builds the same clear description block for every route
const howTo = (o: { route: string; login: boolean; send: string; example?: string; notes?: string }) =>
  [
    `**Route:** \`${o.route}\``,
    `**Login needed:** ${o.login ? "Yes, click Authorize and paste your token first" : "No"}`,
    `**What to send:** ${o.send}`,
    o.example ? `**Example:** \`${o.example}\`` : "",
    o.notes ?? "",
  ]
    .filter(Boolean)
    .join("\n\n");

// ---------- the spec ----------
export const openapiSpec = {
  openapi: "3.0.3",
  info: {
    title: "MIVLO API",
    version: "1.0.0",
    description: [
      "Backend API for MIVLO, an Instagram-like social app.",
      "",
      "### How to test protected routes",
      "1. Call `POST /api/auth/login` and copy the `token` from the response.",
      "2. Click **Authorize** (top right), paste the token, click Authorize.",
      "3. Now every route with a lock icon works.",
    ].join("\n"),
  },
  // "/" = the same server that is showing this page
  servers: [{ url: "/", description: "This server" }],
  tags: [
    { name: "Auth", description: "Sign up, log in, current user" },
    { name: "Posts", description: "Create and view posts" },
    { name: "Users", description: "User profiles, their posts, edit my profile and avatar" },
    { name: "Likes", description: "Like and unlike posts" },
    { name: "Comments", description: "Comment on posts, edit and delete comments" },
    { name: "Follows", description: "Follow and unfollow users, followers and following lists" },
    { name: "Feed", description: "Home feed: posts from people you follow" },
    { name: "Shares", description: "Send a post to another user, inbox, sent list, unsend" },
  ],

  components: {
    // matches src/middleware/auth.middleware.ts: Authorization: Bearer <jwt>
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },

    schemas: {
      Error: {
        type: "object",
        properties: { message: { type: "string" } },
      },
      // a user as the API returns it (never includes password)
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "USER id (your user id)" },
          email: { type: "string", example: "ahtisham@example.com" },
          username: { type: "string", example: "ahtisham" },
          name: { type: "string", nullable: true, example: "Ahtisham" },
          dateOfBirth: { type: "string", format: "date-time" },
          bio: { type: "string", nullable: true },
          avatarUrl: { type: "string", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      // returned by signup and login
      AuthResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          token: { type: "string", example: "eyJhbGciOiJIUzI1NiIs..." },
          user: ref("User"),
        },
      },
      // the short user shown next to a post
      PostAuthor: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "USER id of this person" },
          username: { type: "string", example: "ahtisham" },
          avatarUrl: { type: "string", nullable: true },
        },
      },
      // one slide of a post (image or video), sorted by position
      PostMedia: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "MEDIA id (one slide; not a post id)" },
          type: { type: "string", enum: ["IMAGE", "VIDEO"], example: "IMAGE" },
          url: {
            type: "string",
            description: "The image, or the video file (show it in a <video> tag)",
            example: "https://res.cloudinary.com/demo/image/upload/v1/mivlo/posts/abc.jpg",
          },
          thumbnailUrl: {
            type: "string",
            nullable: true,
            description: "VIDEO only: a JPG of the first frame (poster). null for images",
            example: null,
          },
          position: { type: "integer", example: 0, description: "Slide order: 0 = first" },
        },
      },
      // a post with its author (PATCH /api/posts/{postId} returns this, without media)
      Post: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "POST id (use it as `postId` in /api/posts/{postId}/...)" },
          shortCode: {
            type: "string",
            description: "8-char code for the SHARE LINK /p/{shortCode}. Open it with GET /api/posts/{shortCode}. Links only: every other route still needs `id`",
            example: "aZ3k9Qx2",
          },
          imageUrl: {
            type: "string",
            description: "COVER picture: the first slide's image, or its thumbnail if the first slide is a video (use it for grids/previews)",
            example: "https://res.cloudinary.com/demo/image/upload/v1/mivlo/posts/abc.jpg",
          },
          caption: { type: "string", nullable: true, example: "Sunset at the beach" },
          authorId: { type: "string", format: "uuid", description: "USER id of the post's author" },
          author: ref("PostAuthor"),
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      // a post + all its slides (POST /api/posts)
      PostWithMedia: {
        allOf: [
          ref("Post"),
          {
            type: "object",
            properties: {
              media: {
                type: "array",
                items: ref("PostMedia"),
                description: `Every slide in order (1 to ${MEDIA_MAX_FILES}). One item = a normal post; more = a carousel`,
              },
            },
          },
        ],
      },
      // one opened post (GET /api/posts/{postId}): the post + slides + like info for the logged-in user
      PostDetail: {
        allOf: [
          ref("PostWithMedia"),
          {
            type: "object",
            properties: {
              likeCount: { type: "integer", example: 3, description: "How many users liked this post" },
              likedByMe: { type: "boolean", example: true, description: "Did the logged-in user like it? (filled or empty heart)" },
            },
          },
        ],
      },
      // a post in a profile list: no author (the user is sent once at the top)
      PostListItem: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "POST id (use it as `postId` in /api/posts/{postId}/...)" },
          shortCode: {
            type: "string",
            description: "8-char code for the SHARE LINK /p/{shortCode}. Open it with GET /api/posts/{shortCode}. Links only: every other route still needs `id`",
            example: "aZ3k9Qx2",
          },
          imageUrl: {
            type: "string",
            description: "COVER picture: the first slide's image, or its thumbnail if the first slide is a video (use it for grids/previews)",
            example: "https://res.cloudinary.com/demo/image/upload/v1/mivlo/posts/abc.jpg",
          },
          caption: { type: "string", nullable: true, example: "Sunset at the beach" },
          authorId: { type: "string", format: "uuid", description: "USER id of the post's author" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          likeCount: { type: "integer", example: 3, description: "How many users liked this post" },
          commentCount: { type: "integer", example: 2, description: "How many comments this post has" },
          likedByMe: { type: "boolean", example: false, description: "Did the logged-in user like it?" },
          mediaCount: { type: "integer", example: 3, description: "How many slides. More than 1 = show the carousel icon on the grid" },
          coverType: { type: "string", enum: ["IMAGE", "VIDEO"], example: "IMAGE", description: "Type of the FIRST slide. VIDEO = show the play icon on the grid" },
        },
      },
      // a post in the home feed: post + author + slides + counts
      FeedPost: {
        allOf: [
          ref("PostWithMedia"),
          {
            type: "object",
            properties: {
              likeCount: { type: "integer", example: 12 },
              commentCount: { type: "integer", example: 3 },
              likedByMe: { type: "boolean", example: false },
            },
          },
        ],
      },
      // a public profile header (GET /api/users/{username})
      UserProfile: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "USER id of this profile" },
          username: { type: "string", example: "sara" },
          name: { type: "string", nullable: true, example: "Sara" },
          bio: { type: "string", nullable: true, example: "Photos of my travels" },
          avatarUrl: { type: "string", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          postCount: { type: "integer", example: 12 },
          followerCount: { type: "integer", example: 120 },
          followingCount: { type: "integer", example: 80 },
          isFollowing: {
            type: "boolean",
            example: true,
            description: "Do YOU follow this user? (Follow / Following button)",
          },
          isMe: {
            type: "boolean",
            example: false,
            description: "Is this your own profile? (show Edit profile instead of Follow)",
          },
        },
      },
      // one person in a followers / following list
      FollowListUser: {
        allOf: [
          ref("PostAuthor"),
          {
            type: "object",
            properties: {
              followedAt: { type: "string", format: "date-time", description: "When the follow happened" },
            },
          },
        ],
      },
      // a comment with its writer (list, edit)
      Comment: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "COMMENT id (use it as `commentId` in /api/comments/{commentId})" },
          content: { type: "string", example: "Nice photo!" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: {
            type: "string",
            format: "date-time",
            description: "Different from createdAt if the comment was edited (show \"edited\")",
          },
          user: ref("PostAuthor"),
        },
      },
      // the small post preview inside a share (inbox / sent)
      SharedPost: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "POST id (use it as `postId` to open the post)" },
          shortCode: {
            type: "string",
            description: "8-char code for the SHARE LINK /p/{shortCode}. Open it with GET /api/posts/{shortCode}. Links only: every other route still needs `id`",
            example: "aZ3k9Qx2",
          },
          imageUrl: {
            type: "string",
            description: "COVER picture: the first slide's image, or its thumbnail if the first slide is a video (use it for grids/previews)",
            example: "https://res.cloudinary.com/demo/image/upload/v1/mivlo/posts/abc.jpg",
          },
          caption: { type: "string", nullable: true, example: "Sunset at the beach" },
          author: ref("PostAuthor"),
        },
      },
      // one share in MY inbox: who sent it + the post
      InboxShare: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "SHARE id" },
          message: { type: "string", nullable: true, example: "look at this" },
          createdAt: { type: "string", format: "date-time" },
          sender: ref("PostAuthor"),
          post: ref("SharedPost"),
        },
      },
      // one share in MY sent list: who I sent it to + the post
      SentShare: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid", description: "SHARE id (use it as `shareId` in DELETE /api/shares/{shareId} to unsend)" },
          message: { type: "string", nullable: true, example: "look at this" },
          createdAt: { type: "string", format: "date-time" },
          receiver: ref("PostAuthor"),
          post: ref("SharedPost"),
        },
      },
    },
  },

  paths: {
    // ===== Auth =====
    "/api/auth/signup": {
      post: {
        tags: ["Auth"],
        summary: "Create a new account",
        description: howTo({
          route: "POST /api/auth/signup",
          login: false,
          send: "JSON body with `username`, `email`, `password`, `dateOfBirth` (YYYY-MM-DD). `name` is optional.",
          notes:
            "Username must be 3-30 characters: lowercase letters, numbers, `.` or `_`. " +
            "Username and email are saved trimmed and lowercased. Returns a token, so you are logged in right away.",
        }),
        requestBody: body({
          type: "object",
          required: ["username", "email", "password", "dateOfBirth"],
          properties: {
            username: { type: "string", pattern: "^[a-z0-9._]{3,30}$", example: "ahtisham" },
            email: { type: "string", format: "email", example: "ahtisham@example.com" },
            password: {
              type: "string",
              minLength: PASSWORD_MIN,
              maxLength: PASSWORD_MAX,
              example: "Test@1234",
              description:
                "Must contain a lowercase letter, an uppercase letter, a number and a special character",
            },
            name: { type: "string", example: "Ahtisham" },
            dateOfBirth: { type: "string", format: "date", example: "2000-01-15" },
          },
        }),
        responses: {
          201: json("User created", ref("AuthResponse")),
          400: json("Missing fields, invalid username, weak password, invalid or future date of birth", {
            type: "object",
            properties: {
              message: { type: "string", example: "Password is too weak" },
              errors: {
                type: "array",
                items: { type: "string" },
                description: "only for a weak password: every rule it breaks",
                example: [
                  "Password must contain an uppercase letter",
                  "Password must contain a special character",
                ],
              },
            },
          }),
          409: err("Username or email already taken"),
          500: serverError,
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in with email and password",
        description: howTo({
          route: "POST /api/auth/login",
          login: false,
          send: "JSON body with `email` and `password`.",
          notes: "Email is case-insensitive. Copy the `token` from the response and use it in **Authorize**.",
        }),
        requestBody: body({
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "ahtisham@example.com" },
            password: { type: "string", example: "Test@1234" },
          },
        }),
        responses: {
          200: json("Logged in", ref("AuthResponse")),
          400: err("Email or password missing"),
          401: err("Wrong email or password (same message for both)"),
          500: serverError,
        },
      },
    },
    "/api/auth/check-username": {
      get: {
        tags: ["Auth"],
        summary: "Check if a username is free",
        description: howTo({
          route: "GET /api/auth/check-username?username=<name>",
          login: false,
          send: "Query param `username`.",
          example: "/api/auth/check-username?username=ahtisham",
          notes: "Used on the signup screen while the user types. 400 if the name breaks the username rule (3-30 chars: a-z, 0-9, `.`, `_`); otherwise 200: read `available`.",
        }),
        parameters: [
          {
            name: "username",
            in: "query",
            required: true,
            schema: { type: "string", example: "ahtisham" },
          },
        ],
        responses: {
          200: json("Check done (taken or free, read `available`)", {
            type: "object",
            properties: {
              username: { type: "string", example: "ahtisham" },
              available: { type: "boolean", example: false },
              message: { type: "string", example: "Username is already taken. Try another one." },
            },
          }),
          400: err("username query param missing, or not a valid username"),
          500: serverError,
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get the logged-in user",
        description: howTo({
          route: "GET /api/auth/me",
          login: true,
          send: "Nothing. The user is found from the token.",
          notes: "Used when the app starts, to know who is logged in.",
        }),
        security: secured,
        responses: {
          200: json("The current user", {
            type: "object",
            properties: { user: ref("User") },
          }),
          401: unauthorized,
          404: err("Token valid but user no longer exists"),
          500: serverError,
        },
      },
    },

    // ===== Posts =====
    "/api/posts": {
      post: {
        tags: ["Posts"],
        summary: "Create a post",
        description: howTo({
          route: "POST /api/posts",
          login: true,
          send:
            `Form data (multipart/form-data): \`media\` = 1 to ${MEDIA_MAX_FILES} files, ALL in the same field name \`media\` ` +
            `(images: JPG, PNG, WEBP max ${IMAGE_MAX_MB} MB; videos: MP4, MOV, WEBM max ${VIDEO_MAX_MB} MB), ` +
            `\`caption\` = optional text (max ${CAPTION_MAX} characters).`,
          example:
            'curl -X POST http://localhost:5000/api/posts -H "Authorization: Bearer <token>" ' +
            '-F "media=@photo1.jpg" -F "media=@clip.mp4" -F "caption=Weekend"',
          notes:
            "One file = a normal post; several = a carousel. The ORDER you send the files is the slide order (first file = position 0). " +
            "Every file goes to Cloudinary (videos also get a JPG thumbnail). If ANY upload fails, the ones that worked are deleted and nothing is saved. " +
            "`imageUrl` is the cover (first slide, or its thumbnail for a video). " +
            "The author is the logged-in user (from the token), never from the body.",
        }),
        security: secured,
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["media"],
                properties: {
                  media: {
                    type: "array",
                    minItems: 1,
                    maxItems: MEDIA_MAX_FILES,
                    items: { type: "string", format: "binary" },
                    description:
                      `1 to ${MEDIA_MAX_FILES} files, in slide order. Images JPG/PNG/WEBP max ${IMAGE_MAX_MB} MB, ` +
                      `videos MP4/MOV/WEBM max ${VIDEO_MAX_MB} MB. Use "Add item" to pick more than one`,
                  },
                  caption: { type: "string", maxLength: CAPTION_MAX, example: "Sunset at the beach" },
                },
              },
            },
          },
        },
        responses: {
          201: json("Post created", {
            type: "object",
            properties: {
              message: { type: "string", example: "Post created successfully" },
              post: ref("PostWithMedia"),
            },
          }),
          400: err(
            `No file, wrong file type, image over ${IMAGE_MAX_MB} MB or video over ${VIDEO_MAX_MB} MB, ` +
              `more than ${MEDIA_MAX_FILES} files, files not in the \`media\` field, or caption over ${CAPTION_MAX} characters`,
          ),
          401: unauthorized,
          500: serverError,
          502: err("Cloudinary is unavailable, upload failed (nothing was saved)"),
        },
      },
    },
    "/api/posts/{postId}": {
      get: {
        tags: ["Posts"],
        summary: "Get one post by id or short code",
        description: howTo({
          route: "GET /api/posts/{postId}",
          login: true,
          send: "The post's **id** (uuid) OR its 8-char **shortCode** in the URL (copy either from create post, feed or a profile list; the short code is also the end of a share link `/p/aZ3k9Qx2`).",
          example: "/api/posts/aZ3k9Qx2   or   /api/posts/3f1c2a9e-1b2c-4d5e-8f90-123456789abc",
          notes: "Used when you open one post (tap in a grid, shared link, notification). Returns the post with its author, `media` (every slide in order), `likeCount`, and `likedByMe` (true if YOU liked it).",
        }),
        security: secured,
        parameters: [
          postIdOrCodeParam,
        ],
        responses: {
          200: json("The post", {
            type: "object",
            properties: { post: ref("PostDetail") },
          }),
          401: unauthorized,
          404: err("No post with this id or short code"),
          500: serverError,
        },
      },
      patch: {
        tags: ["Posts"],
        summary: "Edit a post's caption (only the author)",
        description: howTo({
          route: "PATCH /api/posts/{postId}",
          login: true,
          send: `The post \`id\` in the URL and a JSON body with \`caption\` (max ${CAPTION_MAX} characters). Send \`""\` to remove the caption.`,
          example: '{ "caption": "New caption" }',
          notes: "Only the caption can change, not the photos/videos. The response has no `media` list (reload the post if you need it). Only the post's author may edit it (403 for anyone else).",
        }),
        security: secured,
        parameters: [
          postIdParam,
        ],
        requestBody: body({
          type: "object",
          required: ["caption"],
          properties: {
            caption: { type: "string", maxLength: CAPTION_MAX, example: "New caption" },
          },
        }),
        responses: {
          200: json("Post updated", {
            type: "object",
            properties: {
              message: { type: "string", example: "Post updated successfully" },
              post: ref("Post"),
            },
          }),
          400: err(`caption missing / not text, or over ${CAPTION_MAX} characters`),
          401: unauthorized,
          403: err("Not your post"),
          404: err("No post with this id"),
          500: serverError,
        },
      },
      delete: {
        tags: ["Posts"],
        summary: "Delete a post (only the author)",
        description: howTo({
          route: "DELETE /api/posts/{postId}",
          login: true,
          send: "The **post id** (`postId`) in the URL. No body.",
          notes:
            "Deletes the post from the database (likes, comments, shares and slides go with it), then every image/video file from Cloudinary. " +
            "Only the post's author may delete it (403 for anyone else).",
        }),
        security: secured,
        parameters: [
          postIdParam,
        ],
        responses: {
          200: json("Post deleted", {
            type: "object",
            properties: { message: { type: "string", example: "Post deleted successfully" } },
          }),
          401: unauthorized,
          403: err("Not your post"),
          404: err("No post with this id"),
          500: serverError,
        },
      },
    },

    // ===== Likes =====
    "/api/posts/{postId}/like": {
      post: {
        tags: ["Likes"],
        summary: "Like a post",
        description: howTo({
          route: "POST /api/posts/{postId}/like",
          login: true,
          send: "The **post id** (`postId`) in the URL. No body.",
          notes:
            "Liking the same post twice returns 409 (the database allows one like per user per post). " +
            "Returns the new `likeCount` so the app can update the heart counter.",
        }),
        security: secured,
        parameters: [
          postIdParam,
        ],
        responses: {
          201: json("Post liked", {
            type: "object",
            properties: {
              message: { type: "string", example: "Post liked" },
              liked: { type: "boolean", example: true },
              likeCount: { type: "integer", example: 1 },
            },
          }),
          401: unauthorized,
          404: err("No post with this id"),
          409: err("You already liked this post"),
          500: serverError,
        },
      },
      delete: {
        tags: ["Likes"],
        summary: "Unlike a post",
        description: howTo({
          route: "DELETE /api/posts/{postId}/like",
          login: true,
          send: "The **post id** (`postId`) in the URL. No body.",
          notes:
            "Removes your like. 404 if you have not liked this post (or the post does not exist). " +
            "Returns the new `likeCount`.",
        }),
        security: secured,
        parameters: [
          postIdParam,
        ],
        responses: {
          200: json("Post unliked", {
            type: "object",
            properties: {
              message: { type: "string", example: "Post unliked" },
              liked: { type: "boolean", example: false },
              likeCount: { type: "integer", example: 0 },
            },
          }),
          401: unauthorized,
          404: err("You have not liked this post"),
          500: serverError,
        },
      },
    },
    "/api/posts/{postId}/likes": {
      get: {
        tags: ["Likes"],
        summary: "List who liked a post",
        description: howTo({
          route: "GET /api/posts/{postId}/likes",
          login: true,
          send: "The **post id** (`postId`) in the URL. No body.",
          example: "/api/posts/3f1c2a9e-1b2c-4d5e-8f90-123456789abc/likes",
          notes:
            "The list you see when you tap \"3 likes\". Newest likes first. " +
            "Returns an empty list if nobody liked it yet, and 404 if the post does not exist." +
            pageNote,
        }),
        security: secured,
        parameters: [
          postIdParam,
          ...pageParams,
        ],
        responses: {
          200: json("Users who liked the post", {
            type: "object",
            properties: {
              count: { type: "integer", example: 120, description: "Total likes on the post" },
              nextCursor,
              users: {
                type: "array",
                items: {
                  allOf: [
                    ref("PostAuthor"),
                    {
                      type: "object",
                      properties: {
                        likedAt: { type: "string", format: "date-time" },
                      },
                    },
                  ],
                },
              },
            },
          }),
          401: unauthorized,
          404: err("No post with this id"),
          500: serverError,
        },
      },
    },

    // ===== Shares =====
    "/api/posts/{postId}/share": {
      post: {
        tags: ["Shares"],
        summary: "Send a post to another user",
        description: howTo({
          route: "POST /api/posts/{postId}/share",
          login: true,
          send: `The post \`id\` in the URL and a JSON body with \`username\` (who gets it) and an optional \`message\` (max ${SHARE_MESSAGE_MAX} characters).`,
          example: '{ "username": "sara", "message": "look at this" }',
          notes:
            "Username is case-insensitive. You cannot send to yourself (400). " +
            "Sending the same post to the same person again is allowed (each send is a new share). " +
            "An empty `message` is saved as null.",
        }),
        security: secured,
        parameters: [
          postIdParam,
        ],
        requestBody: body({
          type: "object",
          required: ["username"],
          properties: {
            username: {
              type: "string",
              example: "sara",
              description: "USERNAME of the RECEIVER (who gets the post), NOT a user id. The sender is you (from the token).",
            },
            message: {
              type: "string",
              maxLength: SHARE_MESSAGE_MAX,
              example: "look at this",
              description: "Optional note shown with the post in the receiver's inbox",
            },
          },
        }),
        responses: {
          201: json("Post shared", {
            type: "object",
            properties: {
              message: { type: "string", example: "Post shared" },
              share: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid", description: "SHARE id (use it as `shareId` to unsend)" },
                  senderId: { type: "string", format: "uuid", description: "SENDER user id (you, the logged-in user)" },
                  receiverId: { type: "string", format: "uuid", description: "RECEIVER user id (the user you sent it to)" },
                  postId: { type: "string", format: "uuid", description: "POST id of the shared post" },
                  message: { type: "string", nullable: true, example: "look at this" },
                  createdAt: { type: "string", format: "date-time" },
                  receiver: ref("PostAuthor"),
                },
              },
            },
          }),
          400: err(`username missing, sending to yourself, or message over ${SHARE_MESSAGE_MAX} characters`),
          401: unauthorized,
          404: err("No user with this username, or no post with this id"),
          500: serverError,
        },
      },
    },
    "/api/shares/inbox": {
      get: {
        tags: ["Shares"],
        summary: "Posts other people sent me",
        description: howTo({
          route: "GET /api/shares/inbox",
          login: true,
          send: "Nothing for the first page. Optional `limit`; `cursor` for the next page.",
          example: "/api/shares/inbox?limit=10",
          notes:
            "Newest first. Each item has the `sender`, their `message`, and a preview of the `post` " +
            "(the post's `author` can be someone other than the sender). " +
            "If a post is deleted, its shares disappear too." +
            " **Paginated:** pass `nextCursor` back as `cursor` until it is `null`.",
        }),
        security: secured,
        parameters: [...pageParams],
        responses: {
          200: json("One page of my inbox", {
            type: "object",
            properties: {
              shares: { type: "array", items: ref("InboxShare") },
              nextCursor,
            },
          }),
          401: unauthorized,
          500: serverError,
        },
      },
    },
    "/api/shares/sent": {
      get: {
        tags: ["Shares"],
        summary: "Posts I sent to other people",
        description: howTo({
          route: "GET /api/shares/sent",
          login: true,
          send: "Nothing for the first page. Optional `limit`; `cursor` for the next page.",
          example: "/api/shares/sent?limit=10",
          notes:
            "Newest first. Each item has the `receiver` (who you sent it to), your `message`, and a preview of the `post`." +
            " **Paginated:** pass `nextCursor` back as `cursor` until it is `null`.",
        }),
        security: secured,
        parameters: [...pageParams],
        responses: {
          200: json("One page of my sent shares", {
            type: "object",
            properties: {
              shares: { type: "array", items: ref("SentShare") },
              nextCursor,
            },
          }),
          401: unauthorized,
          500: serverError,
        },
      },
    },
    "/api/shares/{shareId}": {
      delete: {
        tags: ["Shares"],
        summary: "Unsend a share (only the sender)",
        description: howTo({
          route: "DELETE /api/shares/{shareId}",
          login: true,
          send: "The **share id** (`shareId`) in the URL: the `id` of an item in `GET /api/shares/sent`. No body.",
          notes:
            "Removes the share for both people: it disappears from the receiver's inbox too. " +
            "Only the sender may unsend (403 for the receiver or anyone else).",
        }),
        security: secured,
        parameters: [
          shareIdParam,
        ],
        responses: {
          200: json("Share removed", {
            type: "object",
            properties: { message: { type: "string", example: "Share removed" } },
          }),
          401: unauthorized,
          403: err("You did not send this share"),
          404: err("No share with this id"),
          500: serverError,
        },
      },
    },

    // ===== Feed =====
    "/api/feed": {
      get: {
        tags: ["Feed"],
        summary: "Home feed (people you follow + your own posts)",
        description: howTo({
          route: "GET /api/feed",
          login: true,
          send: "Nothing for the first page. Optional `limit`; `cursor` for the next page.",
          example: "/api/feed?limit=10",
          notes:
            "Newest first. Each post carries its own `author`, `likeCount`, `commentCount` and `likedByMe`. " +
            "Empty list if you follow nobody and have no posts." +
            " **Paginated:** pass `nextCursor` back as `cursor` until it is `null`.",
        }),
        security: secured,
        parameters: [...pageParams],
        responses: {
          200: json("One page of the feed", {
            type: "object",
            properties: {
              posts: { type: "array", items: ref("FeedPost") },
              nextCursor,
            },
          }),
          401: unauthorized,
          500: serverError,
        },
      },
    },

    // ===== Comments =====
    "/api/posts/{postId}/comments": {
      post: {
        tags: ["Comments"],
        summary: "Comment on a post",
        description: howTo({
          route: "POST /api/posts/{postId}/comments",
          login: true,
          send: `The post \`id\` in the URL and a JSON body with \`content\` (max ${COMMENT_MAX} characters).`,
          example: '{ "content": "Nice photo!" }',
          notes:
            "Text is trimmed; only spaces counts as empty (400). " +
            "You can comment on the same post as many times as you want.",
        }),
        security: secured,
        parameters: [
          postIdParam,
        ],
        requestBody: body({
          type: "object",
          required: ["content"],
          properties: {
            content: { type: "string", maxLength: COMMENT_MAX, example: "Nice photo!" },
          },
        }),
        responses: {
          201: json("Comment added", {
            type: "object",
            properties: {
              message: { type: "string", example: "Comment added" },
              comment: {
                allOf: [
                  ref("Comment"),
                  {
                    type: "object",
                    properties: {
                      userId: { type: "string", format: "uuid", description: "USER id of the comment writer (you)" },
                      postId: { type: "string", format: "uuid", description: "POST id the comment is on" },
                    },
                  },
                ],
              },
            },
          }),
          400: err(`content missing, empty, not text, or over ${COMMENT_MAX} characters`),
          401: unauthorized,
          404: err("No post with this id"),
          500: serverError,
        },
      },
      get: {
        tags: ["Comments"],
        summary: "List a post's comments",
        description: howTo({
          route: "GET /api/posts/{postId}/comments",
          login: true,
          send: "The **post id** (`postId`) in the URL. No body.",
          example: "/api/posts/3f1c2a9e-1b2c-4d5e-8f90-123456789abc/comments",
          notes:
            "Oldest first, so the conversation reads top to bottom. " +
            "Empty list if nobody commented yet, 404 if the post does not exist." +
            pageNote,
        }),
        security: secured,
        parameters: [
          postIdParam,
          ...pageParams,
        ],
        responses: {
          200: json("The post's comments", {
            type: "object",
            properties: {
              count: { type: "integer", example: 57, description: "Total comments on the post" },
              comments: { type: "array", items: ref("Comment") },
              nextCursor,
            },
          }),
          401: unauthorized,
          404: err("No post with this id"),
          500: serverError,
        },
      },
    },
    "/api/comments/{commentId}": {
      patch: {
        tags: ["Comments"],
        summary: "Edit a comment (only the writer)",
        description: howTo({
          route: "PATCH /api/comments/{commentId}",
          login: true,
          send: `The comment \`id\` in the URL and a JSON body with \`content\` (max ${COMMENT_MAX} characters).`,
          example: '{ "content": "Edited text" }',
          notes:
            "Only the person who wrote the comment may edit it (403 for anyone else, even the post owner). " +
            "Content cannot be emptied: delete the comment instead.",
        }),
        security: secured,
        parameters: [
          commentIdParam,
        ],
        requestBody: body({
          type: "object",
          required: ["content"],
          properties: {
            content: { type: "string", maxLength: COMMENT_MAX, example: "Edited text" },
          },
        }),
        responses: {
          200: json("Comment updated", {
            type: "object",
            properties: {
              message: { type: "string", example: "Comment updated" },
              comment: ref("Comment"),
            },
          }),
          400: err(`content missing, empty, not text, or over ${COMMENT_MAX} characters`),
          401: unauthorized,
          403: err("Not your comment"),
          404: err("No comment with this id"),
          500: serverError,
        },
      },
      delete: {
        tags: ["Comments"],
        summary: "Delete a comment (writer or post owner)",
        description: howTo({
          route: "DELETE /api/comments/{commentId}",
          login: true,
          send: "The **comment id** (`commentId`) in the URL. No body.",
          notes:
            "Allowed for the person who wrote the comment AND for the owner of the post it is on " +
            "(to remove spam on their own post). 403 for anyone else.",
        }),
        security: secured,
        parameters: [
          commentIdParam,
        ],
        responses: {
          200: json("Comment deleted", {
            type: "object",
            properties: { message: { type: "string", example: "Comment deleted" } },
          }),
          401: unauthorized,
          403: err("Not your comment and not your post"),
          404: err("No comment with this id"),
          500: serverError,
        },
      },
    },


    // ===== Follows =====
    "/api/users/{username}/follow": {
      post: {
        tags: ["Follows"],
        summary: "Follow a user",
        description: howTo({
          route: "POST /api/users/{username}/follow",
          login: true,
          send: "The `username` of the person to follow in the URL. No body.",
          example: "/api/users/sara/follow",
          notes:
            "You can follow someone only once (409 the second time) and cannot follow yourself (400). " +
            "Returns their new `followerCount`.",
        }),
        security: secured,
        parameters: [
          usernameParam("sara"),
        ],
        responses: {
          201: json("User followed", {
            type: "object",
            properties: {
              message: { type: "string", example: "User followed" },
              following: { type: "boolean", example: true },
              followerCount: { type: "integer", example: 1, description: "The other user's new follower count" },
            },
          }),
          400: err("You cannot follow yourself"),
          401: unauthorized,
          404: err("No user with this username"),
          409: err("You already follow this user"),
          500: serverError,
        },
      },
      delete: {
        tags: ["Follows"],
        summary: "Unfollow a user",
        description: howTo({
          route: "DELETE /api/users/{username}/follow",
          login: true,
          send: "The `username` of the person to unfollow in the URL. No body.",
          example: "/api/users/sara/follow",
          notes: "404 if you do not follow them (or the user does not exist). Returns their new `followerCount`.",
        }),
        security: secured,
        parameters: [
          usernameParam("sara"),
        ],
        responses: {
          200: json("User unfollowed", {
            type: "object",
            properties: {
              message: { type: "string", example: "User unfollowed" },
              following: { type: "boolean", example: false },
              followerCount: { type: "integer", example: 0, description: "The other user's new follower count" },
            },
          }),
          401: unauthorized,
          404: err("No user with this username, or you do not follow them"),
          500: serverError,
        },
      },
    },
    "/api/users/{username}/followers": {
      get: {
        tags: ["Follows"],
        summary: "List a user's followers",
        description: howTo({
          route: "GET /api/users/{username}/followers",
          login: true,
          send: "The `username` in the URL. No body.",
          example: "/api/users/sara/followers",
          notes: "People who follow this user, newest first. Empty list if nobody follows them." + pageNote,
        }),
        security: secured,
        parameters: [
          usernameParam("sara"),
          ...pageParams,
        ],
        responses: {
          200: json("Users who follow this user", {
            type: "object",
            properties: {
              count: { type: "integer", example: 120, description: "Total in this list" },
              users: { type: "array", items: ref("FollowListUser") },
              nextCursor,
            },
          }),
          401: unauthorized,
          404: err("No user with this username"),
          500: serverError,
        },
      },
    },
    "/api/users/{username}/following": {
      get: {
        tags: ["Follows"],
        summary: "List who a user follows",
        description: howTo({
          route: "GET /api/users/{username}/following",
          login: true,
          send: "The `username` in the URL. No body.",
          example: "/api/users/sara/following",
          notes: "People this user follows, newest first. Empty list if they follow nobody." + pageNote,
        }),
        security: secured,
        parameters: [
          usernameParam("sara"),
          ...pageParams,
        ],
        responses: {
          200: json("Users this user follows", {
            type: "object",
            properties: {
              count: { type: "integer", example: 120, description: "Total in this list" },
              users: { type: "array", items: ref("FollowListUser") },
              nextCursor,
            },
          }),
          401: unauthorized,
          404: err("No user with this username"),
          500: serverError,
        },
      },
    },

    // ===== Users =====
    "/api/users/search": {
      get: {
        tags: ["Users"],
        summary: "Search users by username or name",
        description: howTo({
          route: "GET /api/users/search?q=<text>",
          login: true,
          send: `Query param \`q\` = the text to search (max ${SEARCH_QUERY_MAX} characters). Optional \`limit\`; \`cursor\` for the next page.`,
          example: "/api/users/search?q=ali&limit=10",
          notes:
            "Finds users whose USERNAME or NAME contains `q` anywhere, case-insensitive (`ALI` finds `ali`, `khalid`, `Alina`). " +
            "A leading `@` is ignored (`@ali` = `ali`). Sorted A to Z by username. " +
            "`isFollowing` = do YOU follow them (Follow / Following button); `isMe` = this is you. " +
            "Public fields only: no email or date of birth." +
            " **Paginated:** pass `nextCursor` back as `cursor` until it is `null`.",
        }),
        security: secured,
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            description: "The SEARCH TEXT (part of a username or name), NOT a user id.",
            schema: { type: "string", maxLength: SEARCH_QUERY_MAX, example: "ali" },
          },
          ...pageParams,
        ],
        responses: {
          200: json("Matching users (empty list if none)", {
            type: "object",
            properties: {
              users: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string", format: "uuid", description: "USER id of this person" },
                    username: { type: "string", example: "ali", description: "Use it in /api/users/{username} to open the profile" },
                    name: { type: "string", nullable: true, example: "Ali Khan" },
                    avatarUrl: { type: "string", nullable: true },
                    isFollowing: { type: "boolean", example: false, description: "Do YOU follow this user?" },
                    isMe: { type: "boolean", example: false, description: "Is this you? (hide the Follow button)" },
                  },
                },
              },
              nextCursor,
            },
          }),
          400: err(`q missing / empty, or over ${SEARCH_QUERY_MAX} characters`),
          401: unauthorized,
          500: serverError,
        },
      },
    },
    "/api/users/me": {
      patch: {
        tags: ["Users"],
        summary: "Edit my profile (name, bio, username)",
        description: howTo({
          route: "PATCH /api/users/me",
          login: true,
          send:
            `JSON body with ANY of \`name\` (max ${NAME_MAX}), \`bio\` (max ${BIO_MAX}), \`username\`. ` +
            "Only the fields you send are changed.",
          example: '{ "bio": "Photos of my travels" }',
          notes:
            "Send `\"\"` for `name` or `bio` to remove it. `username` cannot be removed: it must be 3-30 characters, " +
            "lowercase letters, numbers, `.` or `_` (it is trimmed and lowercased for you). " +
            "Your token keeps working after a username change (the token holds your id, not your username).",
        }),
        security: secured,
        requestBody: body({
          type: "object",
          properties: {
            name: { type: "string", maxLength: NAME_MAX, example: "Ahtisham" },
            bio: { type: "string", maxLength: BIO_MAX, example: "Photos of my travels" },
            username: { type: "string", pattern: "^[a-z0-9._]{3,30}$", example: "ahtisham.k" },
          },
        }),
        responses: {
          200: json("Profile updated", {
            type: "object",
            properties: {
              message: { type: "string", example: "Profile updated" },
              user: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid", description: "USER id (your user id)" },
                  username: { type: "string", example: "ahtisham.k" },
                  email: { type: "string", example: "ahtisham@example.com" },
                  name: { type: "string", nullable: true, example: "Ahtisham" },
                  bio: { type: "string", nullable: true, example: "Photos of my travels" },
                  avatarUrl: { type: "string", nullable: true },
                  updatedAt: { type: "string", format: "date-time" },
                },
              },
            },
          }),
          400: err(
            `Nothing sent, a field is not text, name over ${NAME_MAX} / bio over ${BIO_MAX} characters, or invalid username`,
          ),
          401: unauthorized,
          409: err("Username is already taken"),
          500: serverError,
        },
      },
    },
    "/api/users/me/avatar": {
      put: {
        tags: ["Users"],
        summary: "Upload or replace my avatar",
        description: howTo({
          route: "PUT /api/users/me/avatar",
          login: true,
          send: `Form data (multipart/form-data): \`image\` = the file (JPG, PNG or WEBP, max ${IMAGE_MAX_MB} MB).`,
          notes:
            "The image is saved on Cloudinary as a 400x400 square, cropped around the face. " +
            "If you already had an avatar, the old file is deleted AFTER the new one is saved, " +
            "so a failed upload never leaves you without an avatar.",
        }),
        security: secured,
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: ["image"],
                properties: {
                  image: {
                    type: "string",
                    format: "binary",
                    description: `JPG, PNG or WEBP, max ${IMAGE_MAX_MB} MB`,
                  },
                },
              },
            },
          },
        },
        responses: {
          200: json("Avatar updated", {
            type: "object",
            properties: {
              message: { type: "string", example: "Avatar updated" },
              user: ref("PostAuthor"),
            },
          }),
          400: err(`No image, wrong file type, file over ${IMAGE_MAX_MB} MB, more than one file, or not a real image`),
          401: unauthorized,
          404: err("Token valid but user no longer exists"),
          500: serverError,
          502: err("Cloudinary is unavailable, image upload failed"),
        },
      },
      delete: {
        tags: ["Users"],
        summary: "Remove my avatar",
        description: howTo({
          route: "DELETE /api/users/me/avatar",
          login: true,
          send: "Nothing. No body.",
          notes:
            "Sets `avatarUrl` to null, then deletes the file from Cloudinary. " +
            "404 if you have no avatar.",
        }),
        security: secured,
        responses: {
          200: json("Avatar removed", {
            type: "object",
            properties: { message: { type: "string", example: "Avatar removed" } },
          }),
          401: unauthorized,
          404: err("You do not have an avatar"),
          500: serverError,
        },
      },
    },
    "/api/users/{username}": {
      get: {
        tags: ["Users"],
        summary: "Get a user's profile header",
        description: howTo({
          route: "GET /api/users/{username}",
          login: true,
          send: "The `username` in the URL (any case, it is lowercased).",
          example: "/api/users/sara",
          notes:
            "The top of a profile page: name, bio, avatar, post / follower / following counts, " +
            "`isFollowing` (do you follow them) and `isMe` (your own profile). " +
            "Public data only: no email or date of birth (use `/api/auth/me` for your own).",
        }),
        security: secured,
        parameters: [
          usernameParam("sara"),
        ],
        responses: {
          200: json("The profile", {
            type: "object",
            properties: { user: ref("UserProfile") },
          }),
          401: unauthorized,
          404: err("No user with this username"),
          500: serverError,
        },
      },
    },
    "/api/users/{username}/posts": {
      get: {
        tags: ["Users"],
        summary: "Get all posts of a user (profile grid)",
        description: howTo({
          route: "GET /api/users/{username}/posts",
          login: true,
          send: "The `username` in the URL (any case, it is lowercased).",
          example: "/api/users/ahtisham/posts",
          notes:
            "Used on a profile page. Newest posts first. The user is sent once in `user`, " +
            "so posts do not repeat the author. A user with no posts returns 200 with `posts: []`. " +
            "The total number of posts is `postCount` in `GET /api/users/{username}`." +
            " **Paginated:** send `limit`, then pass `nextCursor` back as `cursor` until it is `null`.",
        }),
        security: secured,
        parameters: [
          usernameParam("ahtisham"),
          ...pageParams,
        ],
        responses: {
          200: json("The user and their posts", {
            type: "object",
            properties: {
              user: ref("PostAuthor"),
              posts: { type: "array", items: ref("PostListItem") },
              nextCursor,
            },
          }),
          401: unauthorized,
          404: err("No user with this username"),
          500: serverError,
        },
      },
    },
  },
};
