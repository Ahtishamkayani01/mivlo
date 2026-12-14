import { Request, Response } from "express";
import { prisma } from "../config/db";
import { MESSAGES } from "../constants/message";
import { Prisma } from "../generated/prisma/client";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";

// POST /api/users/:username/follow
export async function followUser(req: Request, res: Response) {
  const username = (req.params.username as string).toLowerCase();
  const followerId = req.userId!;
  try {
    // 1. Find the user to follow (the URL has a username, but the table needs an id)
    const target = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (!target) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }
    // 2. No following yourself
    if (target.id === followerId) {
      return res
        .status(400)
        .json({ message: MESSAGES.FOLLOW.CANNOT_FOLLOW_SELF });
    }
    await prisma.follow.create({
      data: { followerId, followingId: target.id },
    });
    const followerCount = await prisma.follow.count({
      where: { followingId: target.id },
    });
    return res.status(201).json({
      message: MESSAGES.FOLLOW.FOLLOWED,
      following: true,
      followerCount,
    });
  } catch (err) {
    // P2002 = unique pair broken → already following
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return res
        .status(409)
        .json({ message: MESSAGES.FOLLOW.ALREADY_FOLLOWING });
    }
    console.error("Follow user error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// DELETE /api/users/:username/follow
export async function unfollowUser(req: Request, res: Response) {
  const username = (req.params.username as string).toLowerCase();
  const followerId = req.userId!;

  try {
    // 1. Find the user to unfollow
    const target = await prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });
    if (!target) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    // 2. Delete the follow row by its unique pair
    await prisma.follow.delete({
      where: {
        followerId_followingId: { followerId, followingId: target.id },
      },
    });

    const followerCount = await prisma.follow.count({
      where: { followingId: target.id },
    });
    return res.status(200).json({
      message: MESSAGES.FOLLOW.UNFOLLOWED,
      following: false,
      followerCount,
    });
  } catch (err) {
    // P2025 = no row to delete → you weren't following them
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return res.status(404).json({ message: MESSAGES.FOLLOW.NOT_FOLLOWING });
    }
    console.error("Unfollow user error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// GET /api/users/:username/followers
export async function getFollowers(req: Request, res: Response) {
  const username = (req.params.username as string).toLowerCase();
  const { limit, cursor } = getPageParams(req);

  try {
    // 1. User exists? + total followers
    const target = await prisma.user.findUnique({
      where: { username },
      select: { id: true, _count: { select: { followers: true } } },
    });
    if (!target) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    // 2. One page of follow rows where THIS user is being followed
    const rows = await prisma.follow.findMany({
      where: { followingId: target.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true, // Follow row id → cursor
        createdAt: true,
        follower: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    const nextCursor = getNextCursor(rows, limit);
    const users = rows.map((r) => ({ ...r.follower, followedAt: r.createdAt }));

    return res
      .status(200)
      .json({ count: target._count.followers, users, nextCursor });
  } catch (err) {
    console.error("Get followers error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// GET /api/users/:username/following
export async function getFollowing(req: Request, res: Response) {
  const username = (req.params.username as string).toLowerCase();
  const { limit, cursor } = getPageParams(req);

  try {
    const target = await prisma.user.findUnique({
      where: { username },
      select: { id: true, _count: { select: { following: true } } }, // ← following
    });
    if (!target) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    const rows = await prisma.follow.findMany({
      where: { followerId: target.id }, // ← followerId
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true,
        createdAt: true,
        following: { select: { id: true, username: true, avatarUrl: true } }, // ← following
      },
    });

    const nextCursor = getNextCursor(rows, limit);
    const users = rows.map((r) => ({
      ...r.following,
      followedAt: r.createdAt,
    })); // ← following

    return res
      .status(200)
      .json({ count: target._count.following, users, nextCursor }); // ← following
  } catch (err) {
    console.error("Get following error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}
