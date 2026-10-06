import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ImageOff, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  images: string[];
  label?: string;
}

/** Thumbnail grid of every image uploaded for a listing, click to enlarge. */
export default function ListingImageGallery({ images, label = 'Uploaded images' }: Props) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <div className="rounded-lg border border-border p-3">
      <p className="mb-2 text-[10px] uppercase text-muted-foreground">
        {label} ({images.length})
      </p>
      {images.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ImageOff className="h-4 w-4" /> No images uploaded
        </div>
      ) : (
        <div className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
          {images.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setActive(i)}
              className="group relative aspect-square overflow-hidden rounded-md border border-border"
            >
              <img src={src} alt={`Listing image ${i + 1}`} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              <span className="absolute bottom-0 right-0 bg-background/80 px-1 text-[10px]">{i + 1}</span>
            </button>
          ))}
        </div>
      )}

      <Dialog open={active !== null} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-sm">
              Image {active !== null ? active + 1 : 0} of {images.length} · {images.length} {images.length === 1 ? 'Image' : 'Images'}
            </DialogTitle>
          </DialogHeader>
          {active !== null && (
            <div className="relative">
              <img src={images[active]} alt={`Listing image ${active + 1}`} className="max-h-[70vh] w-full rounded-lg object-contain" />
              {images.length > 1 && (
                <>
                  <button type="button" aria-label="Previous image" onClick={() => setActive((active - 1 + images.length) % images.length)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 shadow">
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button type="button" aria-label="Next image" onClick={() => setActive((active + 1) % images.length)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 shadow">
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
          )}
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pt-2">
              {images.map((src, i) => (
                <button key={`t-${i}`} type="button" onClick={() => setActive(i)} className={`h-14 w-14 shrink-0 overflow-hidden rounded border ${i === active ? 'border-primary ring-2 ring-primary' : 'border-border'}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
