import { Directory, File, Paths } from 'expo-file-system';

function getPhotosDirectory(): Directory {
  const directory = new Directory(Paths.document, 'photos');
  directory.create({ idempotent: true });
  return directory;
}

export function isStoredPhoto(uri: string): boolean {
  return uri.startsWith(getPhotosDirectory().uri);
}

export async function persistPhoto(sourceUri: string): Promise<string> {
  const destination = new File(getPhotosDirectory(), `${Date.now()}.jpg`);
  try {
    new File(sourceUri).copySync(destination);
  } catch {
    const response = await fetch(sourceUri);
    destination.write(new Uint8Array(await response.arrayBuffer()));
  }
  return destination.uri;
}

export function deletePhoto(uri: string): void {
  const file = new File(uri);
  if (file.exists) {
    file.delete();
  }
}

export async function downloadPhoto(url: string): Promise<string | null> {
  try {
    const file = await File.downloadFileAsync(
      url,
      new File(getPhotosDirectory(), `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`),
    );
    return file.uri;
  } catch {
    return null;
  }
}
