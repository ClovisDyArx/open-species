import { getOrCreateContributorId, getSetting } from '@/repositories/settings-repository';
import { identifyPhoto, type IdentifyOutcome } from '@/services/identify-service';
import { normalizeServerUrl } from '@/services/sync-service';

export type AiOutcome = IdentifyOutcome | { status: 'disabled' | 'no-server' };

export async function identifyWithAi(photoUri: string): Promise<AiOutcome> {
  if (getSetting('allow_ai') !== '1') return { status: 'disabled' };
  const serverUrl = normalizeServerUrl(getSetting('server_url') ?? '');
  if (serverUrl === null) return { status: 'no-server' };

  const photoBody = new FormData();
  photoBody.append('file', {
    uri: photoUri,
    name: 'photo.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);

  return identifyPhoto({
    serverUrl,
    contributorId: getOrCreateContributorId(),
    photoBody,
    fetchFn: fetch,
  });
}
