import { Request, Response } from "express";
import { prisma } from "../config/db";
import { CAPTION_MAX, MESSAGES } from "../constants/message";
import { deleteMedia, uploadPostImage, uploadPostVideo } from "../services/upload.service";
import { cursorArgs, getNextCursor, getPageParams } from "../utils/pagination";
import { MediaType, Prisma } from "../generated/prisma/client";
import { mediaSelect } from "../utils/postMedia";
import { generateShortCode, isShortCode } from "../utils/shortCode";

// P2002 on Post = the random shortCode already exists (id is a uuid, never clashes)
const SHORT_CODE_TRIES = 3;
function isUniqueClash(err: unknown) {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

type UploadedMedia = {
  type: MediaType;
  url: string;
  publicId: string;
  thumbnailUrl: string | null;
};

// Pick the right Cloudinary upload by the file's mimetype
async function uploadOne(
  file: Express.Multer.File,
  userId: string,
): Promise<UploadedMedia> {
  if (file.mimetype.startsWith("video/")) {
    const video = await uploadPostVideo(file.buffer, userId);
    return { type: MediaType.VIDEO, ...video };
  }
  const image = await uploadPostImage(file.buffer, userId);
  return { type: MediaType.IMAGE, ...image, thumbnailUrl: null };
}


// Protected:  requireAuth runs first, handleMediaUpload puts the files in req.files
export async function createPost(req: Request, res: Response) {
  try {
    // 1. Check everything BEFORE uploading
    const files = (req.files as Express.Multer.File[]) ?? [];
    if (files.length === 0) {
      return res.status(400).json({ message: MESSAGES.POST.MEDIA_REQUIRED });
    }

    const caption =
      typeof req.body.caption === "string" ? req.body.caption.trim() : "";
    if (caption.length > CAPTION_MAX) {
      return res.status(400).json({ message: MESSAGES.POST.CAPTION_TOO_LONG });
    }

    // 2. Upload all files in parallel; allSettled waits for EVERY one
    const results = await Promise.allSettled(
      files.map((file) => uploadOne(file, req.userId!)),
    );
    const uploaded = results
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);
    const failed = results.find((r) => r.status === "rejected");

    if (failed) {
      // some uploaded, some didn't -> remove the ones that made it
      await Promise.allSettled(
        uploaded.map((m) => deleteMedia(m.publicId, m.type)),
      );
      console.error("Cloudinary upload error:", failed.reason);
      const status =
        (failed.reason as { http_code?: number }).http_code === 400 ? 400 : 502;
      return res.status(status).json({ message: MESSAGES.UPLOAD.FAILED });
    }

    // 3. Save Post + all PostMedia in ONE query (Prisma runs it as a transaction)
    //    New random shortCode on each try, in case one is already taken
    const first = uploaded[0];
    const save = () =>
      prisma.post.create({
        data: {
          shortCode: generateShortCode(),
          imageUrl: first.thumbnailUrl ?? first.url, // cover
          caption: caption || null,
          authorId: req.userId!,
          postMedias: {
            create: uploaded.map((m, index) => ({
              type: m.type,
              url: m.url,
              publicId: m.publicId,
              thumbnailUrl: m.thumbnailUrl,
              position: index,
            })),
          },
        },
        include: {
          author: { select: { id: true, username: true, avatarUrl: true } },
          postMedias: mediaSelect,
        },
      });

    try {
      let post: Awaited<ReturnType<typeof save>> | undefined;
      for (let attempt = 1; !post; attempt++) {
        try {
          post = await save();
        } catch (err) {
          if (!isUniqueClash(err) || attempt >= SHORT_CODE_TRIES) throw err;
        }
      }

      const { postMedias, ...rest } = post;
      return res.status(201).json({
        message: MESSAGES.POST.CREATED,
        post: { ...rest, media: postMedias },
      });
    } catch (err) {
      await Promise.allSettled(
        uploaded.map((m) => deleteMedia(m.publicId, m.type)),
      );
      throw err;
    }
  } catch (err) {
    console.error("Create post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// GET /api/posts/:id   (:id = post uuid OR its 8-char shortCode, e.g. /p/aZ3k9Qx2)
export async function getPostById(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    const post = await prisma.post.findUnique({
      where: isShortCode(id) ? { shortCode: id } : { id },
      include: {
        author: {
          select: { id: true, username: true, avatarUrl: true },
        },
        _count: { select: { likes: true } },
        likes: {
          where: { userId: req.userId! },
          select: { id: true },
        },
        postMedias: mediaSelect,
      },
    });
    if (!post) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }
    const { likes, _count, postMedias, ...rest } = post;

    return res.status(200).json({
      post: {
        ...rest,
        media: postMedias,
        likeCount: _count.likes,
        likedByMe: likes.length > 0,
      },
    });
  } catch (err) {
    console.error("Get post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

//  GET /api/users/:username/posts
export async function getPostsByUsername(req: Request, res: Response) {
  const username = (req.params.username as string).toLowerCase();
  const { limit, cursor } = getPageParams(req);

  try {
    const user = await prisma.user.findUnique({
      where: { username },
      select: { id: true, username: true, avatarUrl: true },
    });
    if (!user) {
      return res.status(404).json({ message: MESSAGES.USER.NOT_FOUND });
    }

    const posts = await prisma.post.findMany({
      where: { authorId: user.id },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      ...cursorArgs(limit, cursor),
      include: {
        _count: { select: { likes: true, comments: true, postMedias: true } },
        likes: { where: { userId: req.userId! }, select: { id: true } },
        // grid shows only the cover, so load just the FIRST slide's type
        postMedias: {
          orderBy: { position: "asc" },
          take: 1,
          select: { type: true },
        },
      },
    });

    const nextCursor = getNextCursor(posts, limit);
    const result = posts.map(({ likes, _count, postMedias, ...rest }) => ({
      ...rest,
      mediaCount: _count.postMedias,
      coverType: postMedias[0]?.type ?? "IMAGE",
      likeCount: _count.likes,
      commentCount: _count.comments,
      likedByMe: likes.length > 0,
    }));

    return res.status(200).json({ user, posts: result, nextCursor });
  } catch (err) {
    console.error("Get user posts error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// PATCH /api/posts/:id  (only the author)
export async function updatePost(req: Request, res: Response) {
  try {
    const id = req.params.id as string;
    if (typeof req.body?.caption !== "string") {
      return res.status(400).json({ message: MESSAGES.POST.CAPTION_REQUIRED });
    }

    const caption = req.body.caption.trim();
    if (caption.length > CAPTION_MAX) {
      return res.status(400).json({ message: MESSAGES.POST.CAPTION_TOO_LONG });
    }

    const existing = await prisma.post.findUnique({
      where: { id },
      select: { authorId: true },
    });

    if (!existing) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }
    if (existing.authorId !== req.userId) {
      return res.status(403).json({ message: MESSAGES.POST.FORBIDDEN });
    }
    // update post
    const post = await prisma.post.update({
      where: { id },
      data: { caption: caption || null },
      include: {
        author: { select: { id: true, username: true, avatarUrl: true } },
        _count: { select: { likes: true } },
      },
    });
    return res.status(200).json({ message: MESSAGES.POST.UPDATED, post });
  } catch (err) {
    console.error("Update post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}

// DELETE /api/posts/:id  (author only)
export async function deletePost(req: Request, res: Response) {
  try {
    const id = req.params.id as string;

    // 1. Read what we must clean up BEFORE deleting
    //    (after delete, Cascade removes the PostMedia rows and we lose the publicIds)
    const existing = await prisma.post.findUnique({
      where: { id },
      select: {
        authorId: true,
        postMedias: { select: { publicId: true, type: true } },
      },
    });
    if (!existing) {
      return res.status(404).json({ message: MESSAGES.POST.NOT_FOUND });
    }
    if (existing.authorId !== req.userId) {
      return res.status(403).json({ message: MESSAGES.POST.FORBIDDEN });
    }

    // 2. Delete from the DB first (Cascade removes likes, comments, media rows...)
    await prisma.post.delete({ where: { id } });

    // 3. Then delete the files from Cloudinary (a failure here doesn't break anything)
    const results = await Promise.allSettled(
      existing.postMedias.map((m) => deleteMedia(m.publicId, m.type)),
    );
    results.forEach((r) => {
      if (r.status === "rejected") {
        console.error("Cloudinary delete failed, orphan file:", r.reason);
      }
    });

    return res.status(200).json({ message: MESSAGES.POST.DELETED });
  } catch (err) {
    console.error("Delete post error:", err);
    return res.status(500).json({ message: MESSAGES.COMMON.SERVER_ERROR });
  }
}