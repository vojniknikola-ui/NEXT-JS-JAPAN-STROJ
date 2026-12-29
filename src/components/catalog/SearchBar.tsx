import { useEffect, useRef } from 'react';
import type { PartData } from './ProductCard';
import { useSuggestions } from './Suggestions';
import { SearchIcon, XIcon } from '@/lib/icons';

interface SearchBarProps {
  searchQuery: string;
  results: PartData[];
  setSearchQuery: (query: string) => void;
}

export default function SearchBar({ searchQuery, setSearchQuery, results }: SearchBarProps) {
  const {field,suggestions} = useSuggestions(searchQuery,results);
  const input = useRef<HTMLInputElement>(null);
  // The page is visible before its scripts are ready. Pick up what was typed in the meantime.
  useEffect(() => {
    const typed = input.current?.value ?? '';
    if (typed !== searchQuery) setSearchQuery(typed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div role="search" className="relative flex min-h-[50px] flex-1 items-center gap-3 rounded-lg border border-white/20 bg-panel pl-4 pr-1 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
      <SearchIcon aria-hidden className="size-5 shrink-0 text-brand" />
      <input
        {...field}
        ref={input}
        data-testid="catalog-search"
        type="search"
        enterKeyHint="search"
        placeholder="Naziv, kataloški broj, brend ili model"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="min-w-0 flex-1 bg-transparent py-3 text-base text-ellipsis text-white outline-none placeholder:text-sm placeholder:text-neutral-400 [&::-webkit-search-cancel-button]:hidden"
        autoComplete="off"
        spellCheck={false}
        aria-label="Pretraga kataloga"
      />
      {suggestions}
      {searchQuery && (
        <button type="button" onClick={() => { setSearchQuery(''); input.current?.focus(); }}
          className="action action-icon text-neutral-300 hover:bg-white/10" aria-label="Obriši pretragu">
          <XIcon className="size-5" />
        </button>
      )}
    </div>
  );
}
