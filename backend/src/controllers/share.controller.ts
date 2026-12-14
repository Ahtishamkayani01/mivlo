import { Request, Response } from "express";
import { prisma } from "../config/db";
import { MESSAGES, SHARE_MESSAGE_MAX } from "../constants/message";
import { Prisma } from "../generated/prisma/client";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";

// POST /api/posts/:id/share   body: { username, message? }
export async function sharePost(req: Request, res: Response) {
  const postId = req.params.id as string;
  const senderId = req.userId!;
  const { username, message } = req.body ?? {};

  // 1. Check the input before touching the DB
  if (typeof username !== "string" || username.trim() === "") {
    return res.status(400).json({ message: MESSAGES.SHARE.RECEIVER_REQUIRED });
  }
  // message is optional: missing or "" → null
  let text: string | null = null;
  if (typeof message === "string" && message.trim() !== "") {
    text = message.trim();
    if (text.length > SHARE_MESSAGE_MAX) {
      return res.status(400).json({ message: MESSAGES.SHARE.MESSAGE_TOO_LONG });
    }
  }

  try {
    // 2. Username → id (the table stores ids)
    const receiver = await prisma.user.findUnique({
      where: { username: username.trim().toLowerCase() },
      select: { id: true },
    });
    if (!receiver) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }
    // 3. No sending to yourself
    if (receiver.id === senderId) {
      return res.status(400).json({ message: MESSAGES.SHARE.CANNOT_SHARE_SELF });
    }

    // 4. Save it
    const share = await prisma.share.create({
      data: { senderId, receiverId: receiver.id, postId, message: text },
      include: {
        receiver: { select: { id: true, username: true, avatarUrl: true } },
      },
    });
    return res.status(201).json({ message: MESSAGES.SHARE.SENT, share });
  } catch (err) {
    // P2003 = foreign key broken → postId doesn't exist
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2003"
    ) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }
    console.error("Share post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}


export async function getInbox(req: Request, res: Response) {
  const myId = req.userId!;
  const { limit, cursor } = getPageParams(req);

  try {
    const shares = await prisma.share.findMany({
      where: { receiverId: myId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true,
        message: true,
        createdAt: true,
        sender: { select: { id: true, username: true, avatarUrl: true } },
        post: {
          select: {
            id: true,
            shortCode: true,
            imageUrl: true,
            caption: true,
            author: { select: { id: true, username: true, avatarUrl: true } },
          },
        },
      },
    });

    const nextCursor = getNextCursor(shares, limit);
    return res.status(200).json({ shares, nextCursor });
  } catch (err) {
    console.error("Get inbox error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// GET /api/shares/sent?limit=&cursor=
export async function getSent(req: Request, res: Response) {
  const myId = req.userId!;
  const { limit, cursor } = getPageParams(req);

  try {
    const shares = await prisma.share.findMany({
      where: { senderId: myId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      select: {
        id: true,
        message: true,
        createdAt: true,
        receiver: { select: { id: true, username: true, avatarUrl: true } },
        post: {
          select: {
            id: true,
            shortCode: true,
            imageUrl: true,
            caption: true,
            author: { select: { id: true, username: true, avatarUrl: true } },
          },
        },
      },
    });

    const nextCursor = getNextCursor(shares, limit);
    return res.status(200).json({ shares, nextCursor });
  } catch (err) {
    console.error("Get sent shares error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// DELETE /api/shares/:id  (only the sender can unsend)
export async function deleteShare(req: Request, res: Response) {
  const shareId = req.params.id as string;
  const myId = req.userId!;

  try {
    // 1. Find it, only the field we need for the owner check
    const share = await prisma.share.findUnique({
      where: { id: shareId },
      select: { senderId: true },
    });
    if (!share) {
      return res.status(404).json({ message: MESSAGES.SHARE.NOT_FOUND });
    }
    // 2. Only the sender may unsend
    if (share.senderId !== myId) {
      return res.status(403).json({ message: MESSAGES.SHARE.FORBIDDEN });
    }

    await prisma.share.delete({ where: { id: shareId } });
    return res.status(200).json({ message: MESSAGES.SHARE.DELETED });
  } catch (err) {
    console.error("Delete share error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}
