import { Request, Response } from "express";
import { prisma } from "../config/db";
import { MESSAGES } from "../constants/message";
import { Prisma } from "../generated/prisma/client";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";

//  POST /api/posts/:id/like
export async function likePost(req: Request, res: Response) {
  const postId = req.params.id as string;
  const userId = req.userId!;
  try {
    await prisma.like.create({ data: { userId, postId } });
    const likeCount = await prisma.like.count({ where: { postId } });
    return res
      .status(201)
      .json({ message: MESSAGES.LIKE.LIKED, liked: true, likeCount });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      // P2002 = unique rule broken → this (userId, postId) pair already exists
      if (err.code === "P2002") {
        return res.status(409).json({ message: MESSAGES.LIKE.ALREADY_LIKED });
      }
      // P2003 = foreign key broken → postId points to a post that doesn't exist
      if (err.code === "P2003") {
        return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
      }
    }
    console.error("Like post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}
// Protected: DELETE /api/posts/:id/like
export async function unlikePost(req: Request, res: Response) {
  const postId = req.params.id as string;
  const userId = req.userId!;

  try {
    await prisma.like.delete({
      where: { userId_postId: { userId, postId } },
    });

    const likeCount = await prisma.like.count({ where: { postId } });
    return res
      .status(200)
      .json({ message: MESSAGES.LIKE.UNLIKED, liked: false, likeCount });
  } catch (err) {
    // P2025 = record to delete was not found → you never liked it (or the post doesn't exist)
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return res.status(404).json({ message: MESSAGES.LIKE.NOT_LIKED });
    }
    console.error("Unlike post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// GET /api/posts/:id/likes
export async function getPostLikes(req: Request, res: Response) {
  const postId = req.params.id as string;
  const { limit, cursor } = getPageParams(req);

  try {
    // 1. Post exists? + total like count
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { _count: { select: { likes: true } } },
    });
    if (!post) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }

    // 2. One page of likes, newest first
    const likes = await prisma.like.findMany({
      where: { postId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true, // the Like row's id → used as the cursor
        createdAt: true,
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    const nextCursor = getNextCursor(likes, limit);
    const users = likes.map((like) => ({
      ...like.user,
      likedAt: like.createdAt,
    }));

    return res
      .status(200)
      .json({ count: post._count.likes, users, nextCursor });
  } catch (err) {
    console.error("Get post likes error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

