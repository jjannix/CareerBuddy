import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import { Brand } from '@/components/layout/brand';
import { ButtonLink } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { CareerForm } from '@/features/careers/career-form';

export const metadata: Metadata = { title: 'New career' };

export default function NewCareerPage() {
  return (
    <main className="min-h-screen">
      <header className="border-border border-b">
        <div className="mx-auto flex h-16 max-w-4xl items-center px-5 sm:px-7">
          <Brand />
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-5 py-8 sm:px-7 sm:py-12">
        <ButtonLink href="/" variant="ghost" size="sm" className="mb-7 -ml-3">
          <ArrowLeft className="size-4" aria-hidden />
          Careers
        </ButtonLink>
        <PageHeader
          eyebrow="New save"
          title="Create a career"
          description="Only the club, initial season and currency are required. Everything else can be refined later."
        />
        <div className="mt-7">
          <CareerForm />
        </div>
      </div>
    </main>
  );
}
