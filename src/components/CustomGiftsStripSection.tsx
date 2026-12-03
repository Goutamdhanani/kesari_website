import React from 'react';
import { Gift } from 'lucide-react';
import { GIFT_HAMPERS, openGiftWhatsApp } from './GiftsHampersPage';

interface CustomGiftsStripSectionProps {
  onViewAll: () => void;
}

export const CustomGiftsStripSection: React.FC<CustomGiftsStripSectionProps> = ({
  onViewAll,
}) => {
  return (
    <section aria-label="Custom Gifts" className="space-y-3.5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Gift size={15} className="text-[#D8FF48]" />
          <h2 className="text-base sm:text-lg font-semibold text-white">Custom Gifts</h2>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-medium text-white/55 hover:text-white transition-colors"
        >
          View All ({GIFT_HAMPERS.length}) ›
        </button>
      </div>

      <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
        {GIFT_HAMPERS.map((gift) => (
          <button
            key={gift.id}
            type="button"
            onClick={() => openGiftWhatsApp(gift)}
            aria-label={`Enquire on WhatsApp about ${gift.title}`}
            className="shrink-0 relative w-[165px] sm:w-[200px] h-[125px] sm:h-[150px] rounded-[20px] sm:rounded-[22px] overflow-hidden border border-white/8 cursor-pointer group bg-[#14161D] text-left"
          >
            <img
              src={gift.image}
              alt={gift.title}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center p-3">
              <span className="text-white text-[11px] font-medium text-center leading-tight line-clamp-2">
                {gift.title}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
