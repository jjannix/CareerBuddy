import { ArrowLeft, SearchX } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <section className="max-w-md text-center">
        <SearchX className="text-subtle mx-auto mb-5 size-10" aria-hidden />
        <p className="text-positive mb-2 text-xs font-semibold tracking-[0.16em] uppercase">
          404
        </p>
        <h1 className="text-3xl font-semibold tracking-[-0.035em]">
          That page is off the team sheet
        </h1>
        <p className="text-muted mt-3 text-sm leading-6">
          The career, season, or record may have been archived, deleted, or
          entered with a malformed address.
        </p>
        <ButtonLink href="/" className="mt-7">
          <ArrowLeft className="size-4" />
          Back to careers
        </ButtonLink>
      </section>
    </main>
  );
}
