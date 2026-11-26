'use client';

import * as React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CATEGORY_DIRECTORY } from '@/lib/mock-data';

export function CategoryCarousel() {
  const trackRef = React.useRef<HTMLDivElement>(null);

  const scrollTrack = React.useCallback((direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;

    const step = Math.max(260, Math.round(el.clientWidth * 0.72));
    if (direction === 1) {
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    } else {
      if (el.scrollLeft <= 8) {
        el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: -step, behavior: 'smooth' });
      }
    }
  }, []);

  return (
    <section
      aria-label="Browse All Categories"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-8"
    >
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-heading font-bold text-2xl sm:text-3xl text-[#08264B] tracking-tight">
            Browse All Categories
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Explore genuine OEM &amp; aftermarket parts across all 8 vehicle systems
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Mobile & Tablet Arrows */}
          <div className="flex lg:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label="Scroll categories left"
              className="w-9 h-9 rounded-full bg-white border border-gray-200 shadow-sm text-[#08264B] hover:bg-[#08264B] hover:text-white flex items-center justify-center transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              aria-label="Scroll categories right"
              className="w-9 h-9 rounded-full bg-white border border-gray-200 shadow-sm text-[#08264B] hover:bg-[#08264B] hover:text-white flex items-center justify-center transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 font-heading font-bold text-xs sm:text-sm text-[#08264B] hover:text-[#EF1717] transition"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Carousel Viewport with Flanking Desktop Arrows */}
      <div className="relative">
        <button
          type="button"
          onClick={() => scrollTrack(-1)}
          aria-label="Previous categories"
          className="hidden lg:flex absolute -left-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white border border-gray-200 shadow-md text-[#08264B] hover:bg-[#08264B] hover:text-white items-center justify-center transition"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-1"
        >
          {CATEGORY_DIRECTORY.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="w-[46%] sm:w-[30%] md:w-[23%] lg:w-[calc((100%-5*16px)/6)] shrink-0 snap-start group bg-[#F4F7FC] hover:bg-[#E6F0FF] border border-gray-100 hover:border-[#08264B]/25 rounded-2xl p-3.5 flex flex-col items-center text-center transition"
            >
              <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-white mb-3">
                <Image
                  src={cat.imageWebp}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 46vw, (max-width: 1024px) 25vw, 16vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="font-heading font-semibold text-xs sm:text-sm text-[#08264B] leading-tight">
                {cat.name}
              </span>
              <span className="text-[11px] text-[#6B7280] mt-0.5">
                {cat.count} parts
              </span>
            </Link>
          ))}
        </div>

        <button
          type="button"
          onClick={() => scrollTrack(1)}
          aria-label="Next categories"
          className="hidden lg:flex absolute -right-5 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white border border-gray-200 shadow-md text-[#08264B] hover:bg-[#08264B] hover:text-white items-center justify-center transition"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </section>
  );
}
