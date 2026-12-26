import { postmortem, ProductError } from '@/lib/api';
import { isUuid } from '@/lib/roles';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return new Response('Unknown incident', { status: 404 });
  try {
    return new Response(await postmortem(id), {
      headers: { 'content-type': 'text/markdown; charset=utf-8', 'content-disposition': `attachment; filename="postmortem-${id}.md"` },
    });
  } catch (e) {
    if (e instanceof ProductError) return new Response(e.message, { status: e.status === 404 ? 404 : 502 });
    throw e; // includes the redirect to the login
  }
}
