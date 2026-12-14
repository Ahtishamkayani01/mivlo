import { Request, Response } from "express";
import { prisma } from "../config/db";
import { MESSAGES } from "../constants/message";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";
import { mediaSelect } from "../utils/postMedia";

// GET /api/feed
export async function getFeed(req: Request, res: Response) {
  const myId = req.userId!;

  const { limit, cursor } = getPageParams(req);
  try {
    const posts = await prisma.post.findMany({
      where: {
        OR: [
          {
            authorId: myId, // my own posts
          },
          {
            author: { followers: { some: { followerId: myId } } }, // posts by people I follow
          },
        ],
      },

      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
        _count: { select: { likes: true, comments: true } },
        likes: { where: { userId: myId }, select: { id: true } },
        postMedias: mediaSelect,
      },
    });

    const nextCursor = getNextCursor(posts, limit);
    const result = posts.map(({ likes, _count, postMedias, ...rest }) => ({
      ...rest,
      media: postMedias,
      likeCount: _count.likes,
      commentCount: _count.comments,
      likedByMe: likes.length > 0,
    }));

    return res.status(200).json({ posts: result, nextCursor });
  } catch (err) {
    console.error("Get feed error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}
