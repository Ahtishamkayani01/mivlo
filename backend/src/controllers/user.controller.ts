import { Request, Response } from "express";
import { prisma } from "../config/db";
import {
  BIO_MAX,
  MESSAGES,
  NAME_MAX,
  SEARCH_QUERY_MAX,
  USERNAME_REGEX,
} from "../constants/message";
import { Prisma } from "../generated/prisma/client";
import { deleteImage, uploadAvatar } from "../services/upload.service";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";

// GET /api/users/:username  (profile header)
export async function getUserProfile(req: Request, res: Response) {
  const username = (req.params.username as string).toLowerCase();
  const myId = req.userId!;

  try {
    const user = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        bio: true,
        avatarUrl: true,
        createdAt: true,
        _count: {
          select: { posts: true, followers: true, following: true },
        },
        // only MY follow row (0 or 1) → am I following this user?
        followers: {
          where: { followerId: myId },
          select: { id: true },
        },
      },
    });
    if (!user) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    const { _count, followers, ...rest } = user;
    return res.status(200).json({
      user: {
        ...rest,
        postCount: _count.posts,
        followerCount: _count.followers,
        followingCount: _count.following,
        isFollowing: followers.length > 0,
        isMe: user.id === myId,
      },
    });
  } catch (err) {
    console.error("Get user profile error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// PATCH /api/users/me  (edit my profile: name, bio, username)
export async function updateMyProfile(req: Request, res: Response) {
  const myId = req.userId!;
  const { name, bio, username } = req.body ?? {};

  // only the fields that were SENT go in here
  const data: { name?: string | null; bio?: string | null; username?: string } =
    {};

  if (name !== undefined) {
    if (typeof name !== "string") {
      return res.status(400).json({ message: MESSAGES.PROFILE.NOT_TEXT });
    }
    const clean = name.trim();
    if (clean.length > NAME_MAX) {
      return res.status(400).json({ message: MESSAGES.PROFILE.NAME_TOO_LONG });
    }
    data.name = clean || null; // "" → remove the name
  }

  if (bio !== undefined) {
    if (typeof bio !== "string") {
      return res.status(400).json({ message: MESSAGES.PROFILE.NOT_TEXT });
    }
    const clean = bio.trim();
    if (clean.length > BIO_MAX) {
      return res.status(400).json({ message: MESSAGES.PROFILE.BIO_TOO_LONG });
    }
    data.bio = clean || null; // "" → remove the bio
  }

  if (username !== undefined) {
    if (typeof username !== "string") {
      return res.status(400).json({ message: MESSAGES.PROFILE.NOT_TEXT });
    }
    const clean = username.trim().toLowerCase();
    if (!USERNAME_REGEX.test(clean)) {
      return res
        .status(400)
        .json({ message: MESSAGES.PROFILE.USERNAME_INVALID });
    }
    data.username = clean; // username can't be removed, only changed
  }

  if (Object.keys(data).length === 0) {
    return res
      .status(400)
      .json({ message: MESSAGES.PROFILE.NOTHING_TO_UPDATE });
  }

  try {
    const user = await prisma.user.update({
      where: { id: myId },
      data,
      select: {
        id: true,
        username: true,
        email: true, // ok here: it's MY own profile
        name: true,
        bio: true,
        avatarUrl: true,
        updatedAt: true,
      },
    });
    return res.status(200).json({ message: MESSAGES.PROFILE.UPDATED, user });
  } catch (err) {
    // P2002 = unique rule broken → someone already has this username
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res.status(409).json({ message: MESSAGES.AUTH.USERNAME_TAKEN });
    }
    console.error("Update profile error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// PUT /api/users/me/avatar  (multipart, field "image")
export async function updateMyAvatar(req: Request, res: Response) {
  const myId = req.userId!;

  if (!req.file) {
    return res.status(400).json({ message: MESSAGES.PROFILE.AVATAR_REQUIRED });
  }

  try {
    // 1. Remember the OLD avatar so we can delete it at the end
    const me = await prisma.user.findUnique({
      where: { id: myId },
      select: { avatarPublicId: true },
    });
    if (!me) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    // 2. Upload the NEW image
    let image: { url: string; publicId: string };
    try {
      image = await uploadAvatar(req.file.buffer, myId);
    } catch (err) {
      console.error("Cloudinary avatar upload error:", err);
      const status =
        (err as { http_code?: number }).http_code === 400 ? 400 : 502;
      return res.status(status).json({ message: MESSAGES.UPLOAD.FAILED });
    }

    // 3. Save it in the DB; if that fails, delete the NEW image
    let user;
    try {
      user = await prisma.user.update({
        where: { id: myId },
        data: { avatarUrl: image.url, avatarPublicId: image.publicId },
        select: { id: true, username: true, avatarUrl: true },
      });
    } catch (err) {
      await deleteImage(image.publicId).catch((e) =>
        console.error("Cleanup failed, orphan avatar:", image.publicId, e),
      );
      throw err;
    }

    // 4. Only now delete the OLD image (failure here is not the user's problem)
    if (me.avatarPublicId) {
      await deleteImage(me.avatarPublicId).catch((e) =>
        console.error("Old avatar delete failed:", me.avatarPublicId, e),
      );
    }

    return res
      .status(200)
      .json({ message: MESSAGES.PROFILE.AVATAR_UPDATED, user });
  } catch (err) {
    console.error("Update avatar error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// DELETE /api/users/me/avatar
export async function deleteMyAvatar(req: Request, res: Response) {
  const myId = req.userId!;

  try {
    // 1. What do we need to delete?
    const me = await prisma.user.findUnique({
      where: { id: myId },
      select: { avatarPublicId: true },
    });
    if (!me) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }
    if (!me.avatarPublicId) {
      return res.status(404).json({ message: MESSAGES.PROFILE.NO_AVATAR });
    }

    // 2. DB first: the app stops showing the avatar right away
    await prisma.user.update({
      where: { id: myId },
      data: { avatarUrl: null, avatarPublicId: null },
    });

    // 3. Then the file (failure = leftover file, user is not affected)
    await deleteImage(me.avatarPublicId).catch((e) =>
      console.error("Avatar file delete failed:", me.avatarPublicId, e),
    );

    return res.status(200).json({ message: MESSAGES.PROFILE.AVATAR_REMOVED });
  } catch (err) {
    console.error("Delete avatar error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}


// GET /api/users/search?q=al&limit=&cursor=
export async function searchUsers(req: Request, res: Response) {
  const myId = req.userId!;
  const { limit, cursor } = getPageParams(req);

  // 1. Read and clean the search text
  const raw = typeof req.query.q === "string" ? req.query.q : "";
  const q = raw.trim().replace(/^@/, ""); // "@ali" → "ali"
  if (q === "") {
    return res.status(400).json({ message: MESSAGES.USER.SEARCH_QUERY_REQUIRED });
  }
  if (q.length > SEARCH_QUERY_MAX) {
    return res.status(400).json({ message: MESSAGES.USER.SEARCH_QUERY_TOO_LONG });
  }

  try {
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: q, mode: "insensitive" } },
          { name: { contains: q, mode: "insensitive" } },
        ],
      },
      orderBy: [{ username: "asc" }, { id: "asc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true,
        username: true,
        name: true,
        avatarUrl: true,
        followers: { where: { followerId: myId }, select: { id: true } },
      },
    });

    const nextCursor = getNextCursor(users, limit);
    const result = users.map(({ followers, ...rest }) => ({
      ...rest,
      isFollowing: followers.length > 0,
      isMe: rest.id === myId,
    }));

    return res.status(200).json({ users: result, nextCursor });
  } catch (err) {
    console.error("Search users error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}