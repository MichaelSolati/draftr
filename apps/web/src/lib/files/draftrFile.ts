export const MAX_DRAFTR_FILE_BYTES = 1024 * 1024;

const ACCEPTED_NAME = /\.draftr$/i;

export interface DraftrFile {
  /** File name without its extension, used as the project name. */
  name: string;
  text: string;
}

/** Reads a dropped or picked file. Rejects other file types and files over 1 MB. */
export async function readDraftrFile(file: File): Promise<DraftrFile> {
  if (!ACCEPTED_NAME.test(file.name)) {
    throw new Error('Choose a .draftr file.');
  }
  if (file.size > MAX_DRAFTR_FILE_BYTES) {
    throw new Error('That file is larger than 1 MB.');
  }
  return {
    name: file.name.replace(/\.[^.]+$/, '').trim() || 'Imported project',
    text: await file.text(),
  };
}
