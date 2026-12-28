import { ArrowRightIcon, SearchIcon } from '@/lib/icons';
import Button from '@/components/ui/Button';

// Plain GET form, so it works on pages that have no catalog state of their own.
export default function SearchForm() {
  return (
    <form action="/catalog" role="search" className="mt-7 flex w-full max-w-[36rem] items-center gap-2.5 rounded-xl bg-white p-1.5 pl-4 text-black focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2 focus-within:ring-offset-black">
      <SearchIcon className="size-5 shrink-0 text-neutral-500" aria-hidden />
      <input type="search" name="q" autoComplete="off" placeholder="Naziv ili kataloški broj" aria-label="Pretraga dijelova"
        className="min-w-0 flex-1 bg-white py-2 text-base outline-none placeholder:text-neutral-500" />
      <Button type="submit" aria-label="Pretraži katalog" className="px-3.5 sm:px-6">
        <span className="max-sm:sr-only">Pretraži</span><ArrowRightIcon className="size-5" />
      </Button>
    </form>
  );
}
