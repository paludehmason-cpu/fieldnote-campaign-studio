import { Check } from 'lucide-react';
import { IMAGE_LIBRARY } from '../lib/catalog';
import { cn } from '../lib/utils';

interface ImagePickerProps {
  value: string;
  onSelect: (url: string, alt: string) => void;
}

export function ImagePicker({ value, onSelect }: ImagePickerProps) {
  return (
    <div className="image-picker" role="group" aria-label="Built-in email images">
      {IMAGE_LIBRARY.map((image) => {
        const selected = value === image.url;
        return (
          <button
            key={image.url}
            type="button"
            className={cn('image-option', selected && 'is-selected')}
            onClick={() => onSelect(image.url, image.alt)}
            aria-pressed={selected}
            title={image.label}
          >
            <img src={image.url} alt="" loading="lazy" />
            <span className="image-option-label">{image.label}</span>
            {selected ? (
              <span className="image-option-check" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
