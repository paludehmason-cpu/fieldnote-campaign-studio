import { useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { normalizeTags } from '../lib/utils';

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  suggestions?: string[];
}

export function TagInput({ value, onChange, suggestions = [] }: TagInputProps) {
  const [draft, setDraft] = useState('');

  const addTags = (raw: string) => {
    const additions = normalizeTags(raw.split(/[,\n]/));
    if (additions.length === 0) return;
    onChange(normalizeTags([...value, ...additions]));
    setDraft('');
  };

  const removeTag = (tag: string) => {
    onChange(value.filter((item) => item !== tag));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addTags(draft);
    } else if (event.key === 'Backspace' && !draft && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  const unusedSuggestions = suggestions.filter((tag) => !value.includes(tag)).slice(0, 8);

  return (
    <div className="tag-input">
      <div className="tag-input-box">
        {value.map((tag) => (
          <span className="tag-chip" key={tag}>
            {tag}
            <button
              type="button"
              className="tag-chip-remove"
              onClick={() => removeTag(tag)}
              aria-label={`Remove tag ${tag}`}
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (draft.trim()) addTags(draft);
          }}
          placeholder={value.length === 0 ? 'Add a tag and press Enter' : 'Add another tag'}
          aria-label="Add a tag"
        />
      </div>
      {unusedSuggestions.length > 0 ? (
        <div className="tag-suggestions">
          <span className="tag-suggestions-label">Suggestions</span>
          {unusedSuggestions.map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag-suggestion"
              onClick={() => addTags(tag)}
              onMouseDown={(event) => event.preventDefault()}
            >
              <Plus size={12} aria-hidden="true" />
              {tag}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
