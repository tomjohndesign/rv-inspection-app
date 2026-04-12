'use client';

import { useRouter } from 'next/navigation';
import { ImageGallery } from '@/components/image-gallery';

export default function GalleryPage() {
  const router = useRouter();

  return (
    <div className="h-screen">
      <ImageGallery onClose={() => router.back()} />
    </div>
  );
}
