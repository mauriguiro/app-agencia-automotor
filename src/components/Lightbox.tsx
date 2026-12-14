import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { VehiclePhoto } from '../types/vehicle';

interface LightboxProps {
  photos: VehiclePhoto[];
  currentIndex: number;
  title: string;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export function Lightbox({
  photos,
  currentIndex,
  title,
  onClose,
  onNavigate,
}: LightboxProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((currentIndex + 1) % photos.length);
      if (e.key === 'ArrowLeft') onNavigate((currentIndex - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, photos.length, onClose, onNavigate]);

  const current = photos[currentIndex];
  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/92 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="flex items-center justify-between text-white mb-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <p className="font-semibold text-sm">{title}</p>
          <p className="text-xs text-slate-400">
            Foto {currentIndex + 1} de {photos.length} · {current.originalName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20 transition cursor-pointer"
          aria-label="Cerrar visor"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div
        className="relative flex-1 flex items-center justify-center min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onNavigate((currentIndex - 1 + photos.length) % photos.length)}
            className="absolute left-2 sm:left-4 z-10 rounded-full bg-black/60 p-3 text-white hover:bg-black/80 transition cursor-pointer"
            aria-label="Foto anterior"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <img
          src={current.url}
          alt={current.originalName}
          className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
        />

        {photos.length > 1 && (
          <button
            type="button"
            onClick={() => onNavigate((currentIndex + 1) % photos.length)}
            className="absolute right-2 sm:right-4 z-10 rounded-full bg-black/60 p-3 text-white hover:bg-black/80 transition cursor-pointer"
            aria-label="Foto siguiente"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>

      {photos.length > 1 && (
        <div
          className="mt-3 flex items-center justify-center gap-2 overflow-x-auto py-1"
          onClick={(e) => e.stopPropagation()}
        >
          {photos.map((photo, idx) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => onNavigate(idx)}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                idx === currentIndex
                  ? 'border-blue-400 scale-105'
                  : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <img src={photo.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
