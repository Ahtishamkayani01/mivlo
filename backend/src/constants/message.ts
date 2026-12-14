export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
export const CAPTION_MAX = 2200;
export const IMAGE_MAX_MB = 10;
export const COMMENT_MAX = 500;
export const PAGE_DEFAULT = 10;
export const PAGE_MAX = 50;
export const NAME_MAX = 50;
export const BIO_MAX = 150;
export const SHARE_MESSAGE_MAX = 300;
export const SEARCH_QUERY_MAX = 50;
export const VIDEO_MAX_MB = 100;
export const MEDIA_MAX_FILES = 10; // Instagram allows up to 10 per post
// 3–30 chars: lowercase letters, numbers, dot, underscore (like Instagram)
export const USERNAME_REGEX = /^[a-z0-9._]{3,30}$/;
export const MESSAGES = {
  COMMON: {
    SERVER_ERROR: "Something went wrong",
  },
  AUTH: {
    SIGNUP_REQUIRED: "Username, email, password and date of birth are required",
    SIGNUP_SUCCESS: "User created successfully",
    LOGIN_REQUIRED: "Email and password are required",
    LOGIN_SUCCESS: "Login successful",
    INVALID_CREDENTIALS: "Invalid email or password",
    NO_TOKEN: "No token provided",
    INVALID_TOKEN: "Invalid or expired token",
    NOT_AUTHENTICATED: "Not authenticated",
    USERNAME_REQUIRED: "Username is required",
    USERNAME_TAKEN: "Username is already taken. Try another one.",
    USERNAME_AVAILABLE: "Username is available",
    EMAIL_TAKEN: "Email is already taken. Try another one.",
  },
  USER: {
    NOT_FOUND: "User not found",
    INVALID_DOB: "Invalid date of birth",
    DOB_IN_PAST: "Date of birth must be in the past",
    SEARCH_QUERY_REQUIRED: "Search text (q) is required",
    SEARCH_QUERY_TOO_LONG: `Search text must be at most ${SEARCH_QUERY_MAX} characters`,
  },
  PROFILE: {
    UPDATED: "Profile updated",
    NOTHING_TO_UPDATE: "Send at least one of: name, bio, username",
    NOT_TEXT: "Name, bio and username must be text",
    NAME_TOO_LONG: `Name must be at most ${NAME_MAX} characters`,
    BIO_TOO_LONG: `Bio must be at most ${BIO_MAX} characters`,
    USERNAME_INVALID:
      "Username must be 3-30 characters: lowercase letters, numbers, . or _",
    AVATAR_REQUIRED: 'Image is required in the "image" field',
    AVATAR_UPDATED: "Avatar updated",
    AVATAR_REMOVED: "Avatar removed",
    NO_AVATAR: "You do not have an avatar",
  },

  PASSWORD: {
    WEAK: "Password is too weak",
    NOT_TEXT: "Password must be text",
    MIN_LENGTH: `Password must be at least ${PASSWORD_MIN} characters`,
    MAX_LENGTH: `Password must be at most ${PASSWORD_MAX} characters`,
    LOWERCASE: "Password must contain a lowercase letter",
    UPPERCASE: "Password must contain an uppercase letter",
    NUMBER: "Password must contain a number",
    SPECIAL: "Password must contain a special character",
  },
  POST: {
    CREATED: "Post created successfully",
    IMAGE_REQUIRED: "Image is required",
    CAPTION_TOO_LONG: `Caption must be at most ${CAPTION_MAX} characters`,
    NOT_FOUND: "Post not found",
    UPDATED: "Post updated successfully",
    FORBIDDEN: "You can only change your own posts",
    CAPTION_REQUIRED: "Caption is required (send an empty string to remove it)",
    DELETED: "Post deleted successfully",
    MEDIA_REQUIRED: "At least one image or video is required",
  },
  LIKE: {
    LIKED: "Post liked",
    ALREADY_LIKED: "You already liked this post",
    UNLIKED: "Post unliked",
    NOT_LIKED: "You have not liked this post",
  },
  COMMENT: {
    CREATED: "Comment added",
    CONTENT_REQUIRED: "Comment text is required",
    TOO_LONG: `Comment must be at most ${COMMENT_MAX} characters`,
    NOT_FOUND: "Comment not found",
    FORBIDDEN: "You can only change your own comments",
    DELETED: "Comment deleted",
    DELETE_FORBIDDEN:
      "You can only delete your own comments or comments on your posts",
    UPDATED: "Comment updated",
  },
  FOLLOW: {
    FOLLOWED: "User followed",
    ALREADY_FOLLOWING: "You already follow this user",
    CANNOT_FOLLOW_SELF: "You cannot follow yourself",
    UNFOLLOWED: "User unfollowed",
    NOT_FOLLOWING: "You do not follow this user",
  },
  SHARE: {
    SENT: "Post shared",
    RECEIVER_REQUIRED: "username of the receiver is required",
    CANNOT_SHARE_SELF: "You cannot share a post with yourself",
    MESSAGE_TOO_LONG: `Message must be at most ${SHARE_MESSAGE_MAX} characters`,
    NOT_FOUND: "Share not found",
    FORBIDDEN: "You can only unsend your own shares",
    DELETED: "Share removed",
  },
  UPLOAD: {
    INVALID_TYPE: "Only JPG, PNG and WEBP images are allowed",
    TOO_LARGE: `Image is too large (max ${IMAGE_MAX_MB} MB)`,
    ONE_IMAGE: 'Send exactly one image in the "image" field',
    FAILED: "Image upload failed",
    MEDIA_INVALID_TYPE:
      "Only JPG, PNG, WEBP images or MP4, MOV, WEBM videos are allowed",
    MEDIA_TOO_LARGE: `File is too large (images max ${IMAGE_MAX_MB} MB, videos max ${VIDEO_MAX_MB} MB)`,
    TOO_MANY_FILES: `You can upload at most ${MEDIA_MAX_FILES} files per post`,
    MEDIA_FIELD: 'Send your files in the "media" field',
  },
} as const;
