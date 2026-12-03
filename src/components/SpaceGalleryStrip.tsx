import React, { useMemo } from 'react';
import { VENUE_PHOTOS } from './GallerySection';

export type SpaceGalleryArea = 'main-hall' | 'joy-hall' | 'cafe' | 'all';

interface SpaceGalleryStripProps {
  area: SpaceGalleryArea;
  spaceLabel: string;
  activeImageUrl: string | null;
  onSelectImage: (imageUrl: string) => void;
}

export const SpaceGalleryStrip: React.FC<SpaceGalleryStripProps> = ({
  area,
  spaceLabel,
  activeImageUrl,
  onSelectImage,
}) => {
  const photos = useMemo(() => {
    const onlyImages = VENUE_PHOTOS.filter((p) => !p.video);
    return area === 'all' ? onlyImages : onlyImages.filter((p) => p.area === area);
  }, [area]);

  if (photos.length === 0) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45">
          {spaceLabel} Gallery ({photos.length})
        </span>
        <span className="text-[10px] text-white/40">Tap photo to preview</span>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {photos.map((photo) => {
          const isSelected = activeImageUrl === photo.image;
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => onSelectImage(photo.image)}
              title={photo.title}
              className={`shrink-0 relative w-[86px] h-[60px] rounded-[12px] overflow-hidden border transition-all ${
                isSelected
                  ? 'border-amber-400 ring-1 ring-amber-400/60 scale-[1.02]'
                  : 'border-white/12 hover:border-white/35 opacity-80 hover:opacity-100'
              }`}
            >
              <img
                src={photo.image}
                alt={photo.title}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
