import { Request, Response } from "express";
import { COMMENT_MAX, MESSAGES } from "../constants/message";
import { prisma } from "../config/db";
import { Prisma } from "../generated/prisma/client";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";

//POST Create comment
export async function createComment(req: Request, res: Response) {
  const postId = req.params.id as string;
  const userId = req.userId!;
  const { content } = req.body ?? {};
  if (typeof content !== "string" || content.trim() === "") {
    return res.status(400).json({ message: MESSAGES.COMMENT.CONTENT_REQUIRED });
  }
  const text = content.trim();
  if (text.length > COMMENT_MAX) {
    return res.status(400).json({ message: MESSAGES.COMMENT.TOO_LONG });
  }

  try {
    const comment = await prisma.comment.create({
      data: { content: text, userId, postId },
      include: {
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });
    return res.status(201).json({ message: MESSAGES.COMMENT.CREATED, comment });
  } catch (err) {
    // P2003 = foreign key broken → postId doesn't exist
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2003"
    ) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }
    console.error("Create comment error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// GET /api/posts/:id/comments
export async function getPostComments(req: Request, res: Response) {
  const postId = req.params.id as string;
  const { limit, cursor } = getPageParams(req);

  try {
    // 1. Post exists? + total comment count, in one query
    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { _count: { select: { comments: true } } },
    });
    if (!post) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }

    // 2. One page of comments, oldest first
    const comments = await prisma.comment.findMany({
      where: { postId },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });

    const nextCursor = getNextCursor(comments, limit);
    return res
      .status(200)
      .json({ count: post._count.comments, comments, nextCursor });
  } catch (err) {
    console.error("Get comments error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// PATCH /api/comments/:id
export async function updateComment(req: Request, res: Response) {
  const id = req.params.id as string;
  const { content } = req.body ?? {};
  if (typeof content !== "string" || content.trim() === "") {
    return res.status(400).json({ message: MESSAGES.COMMENT.CONTENT_REQUIRED });
  }
  const text = content.trim();
  if (text.length > COMMENT_MAX) {
    return res.status(400).json({ message: MESSAGES.COMMENT.TOO_LONG });
  }
  try {
    const existing = await prisma.comment.findUnique({
      where: { id },
      select: { userId: true },
    });

    if (!existing) {
      return res.status(404).json({ message: MESSAGES.COMMENT.NOT_FOUND });
    }
    if (existing.userId !== req.userId) {
      return res.status(403).json({ message: MESSAGES.COMMENT.FORBIDDEN });
    }
    //Update
    const comment = await prisma.comment.update({
      where: { id },
      data: { content: text },
      select: {
        id: true,
        content: true,
        createdAt: true,
        updatedAt: true,
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
    });
  } catch (err) {
    console.error("Update comment error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// DELETE /api/comments/:id
export async function deleteComment(req: Request, res: Response) {
  const id = req.params.id as string;
  const userId = req.userId!;

  try {
    // 1. Find the comment + who owns its post
    const existing = await prisma.comment.findUnique({
      where: { id },
      select: {
        userId: true,
        post: { select: { authorId: true } },
      },
    });
    if (!existing) {
      return res.status(404).json({ message: MESSAGES.COMMENT.NOT_FOUND });
    }

    // 2. Allowed if you wrote it OR you own the post
    const isCommentAuthor = existing.userId === userId;
    const isPostOwner = existing.post.authorId === userId;
    if (!isCommentAuthor && !isPostOwner) {
      return res
        .status(403)
        .json({ message: MESSAGES.COMMENT.DELETE_FORBIDDEN });
    }

    // 3. Delete
    await prisma.comment.delete({ where: { id } });
    return res.status(200).json({ message: MESSAGES.COMMENT.DELETED });
  } catch (err) {
    console.error("Delete comment error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}
