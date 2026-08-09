import { getCareerContext } from './career-queries';

export async function resolveCareerPageContext(
  params: Promise<{ careerId: string }>,
  searchParams: Promise<{ season?: string | string[] }>,
) {
  const [{ careerId }, query] = await Promise.all([params, searchParams]);
  const requestedSeasonId =
    typeof query.season === 'string' ? query.season : null;
  return getCareerContext(careerId, requestedSeasonId);
}
