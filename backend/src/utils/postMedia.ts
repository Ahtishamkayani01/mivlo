// One place that decides what media fields the client gets.
// No publicId: that's our private Cloudinary key.
export const mediaSelect = {
  orderBy: { position: "asc" },
  select: {
    id: true,
    type: true,
    url: true,
    thumbnailUrl: true,
    position: true,
  },
} as const;
