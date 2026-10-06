// Builds optimized Cloudinary delivery URLs for images and videos.
const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

export function cloudinaryImage(publicId: string, width = 1600) {
  if (!cloudName) return "";
  return `https://res.cloudinary.com/${cloudName}/image/upload/f_auto,q_auto,w_${width}/${publicId}`;
}

export function cloudinaryVideo(publicId: string) {
  if (!cloudName) return "";
  return `https://res.cloudinary.com/${cloudName}/video/upload/f_auto,q_auto/${publicId}`;
}
