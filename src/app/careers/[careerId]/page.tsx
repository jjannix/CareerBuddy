import { redirect } from 'next/navigation';
import { getCareerContext } from '@/server/queries/career-queries';

export default async function CareerIndexPage({
  params,
}: {
  params: Promise<{ careerId: string }>;
}) {
  const { careerId } = await params;
  const context = await getCareerContext(careerId);
  redirect(`/careers/${careerId}/overview?season=${context.currentSeason.id}`);
}
