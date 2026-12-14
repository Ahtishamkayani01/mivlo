import { UploadApiOptions, UploadApiResponse } from "cloudinary";
import cloudinary from "../config/cloudinary";
import { MediaType } from "../generated/prisma/client";
// upload_stream uses a callback, so we wrap it in a Promise to use await
function uploadBuffer(
  buffer: Buffer,
  options: UploadApiOptions,
): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err || !result) return reject(err ?? new Error("Upload failed"));
      resolve(result);
    });
    stream.end(buffer);
  });
}

export async function uploadPostImage(buffer: Buffer, userId: string) {
  const result = await uploadBuffer(buffer, {
    resource_type: "image",
    folder: `mivlo/posts/${userId}`,
  });
  return { url: result.secure_url, publicId: result.public_id };
}

export async function deleteImage(publicId: string) {
  await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
}


//Upload avatar
export async function uploadAvatar(buffer: Buffer, userId: string) {
  const result = await uploadBuffer(buffer, {
    resource_type: "image",
    folder: `mivlo/avatars/${userId}`,
    // resize BEFORE saving: 400x400 square, crop around the face
    transformation: [
      { width: 400, height: 400, crop: "fill", gravity: "face" },
    ],
  });
  return { url: result.secure_url, publicId: result.public_id };
}

export async function uploadPostVideo(buffer: Buffer, userId: string) {
  const result = await uploadBuffer(buffer, {
    resource_type: "video",
    folder: `mivlo/posts/${userId}`,
  });

  // Cloudinary can turn any video frame into a JPG just by building a URL.
  // start_offset 0 = the first frame. No second upload needed.
  const thumbnailUrl = cloudinary.url(result.public_id, {
    resource_type: "video",
    format: "jpg",
    secure: true,
    transformation: [{ start_offset: "0" }],
  });

  return { url: result.secure_url, publicId: result.public_id, thumbnailUrl };
}

// Cloudinary keeps images and videos apart, so delete must say which one
export async function deleteMedia(publicId: string, type: MediaType) {
  await cloudinary.uploader.destroy(publicId, {
    resource_type: type === "VIDEO" ? "video" : "image",
  });
}
