import Image from "next/image";
import type { GalleryPhoto } from "@/lib/types";
import MediaPlaceholder from "@/components/ui/MediaPlaceholder";

// Shows the real photo when `src` is set, otherwise the green placeholder.
export default function GalleryPhotoMedia({
  photo,
  className,
  sizes,
  priority,
}: {
  photo: GalleryPhoto;
  className: string;
  sizes: string;
  priority?: boolean;
}) {
  if (!photo.src) return <MediaPlaceholder label={photo.label} className={className} />;
  return (
    <div className={`relative overflow-hidden bg-mist ${className}`}>
      <Image src={photo.src} alt={photo.label} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  );
}
