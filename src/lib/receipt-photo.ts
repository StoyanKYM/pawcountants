import { scanFromURLAsync, type CameraView } from 'expo-camera';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';

import { parseReceipt } from '@/lib/receipt';
import { tryToDelete } from '@/lib/share';

/** Much longer than a slow phone needs for one step. */
const MAX_WAIT = 15_000;

/** The side of one part. On a real phone this size found a code that was 153 pixels wide. */
const PART = 1400;

type Part = { originX: number; originY: number; width: number; height: number };

/** Gives up when the phone does not answer, so that the user never waits for ever. */
async function inTime<T>(work: Promise<T>) {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('The phone did not answer.')), MAX_WAIT);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

/** Where the parts start along one side. They reach both ends and overlap by half or more. */
function getStarts(length: number) {
  const free = Math.max(0, length - PART);
  const steps = Math.ceil(free / (PART / 2));
  return Array.from({ length: steps + 1 }, (_, step) =>
    steps === 0 ? 0 : Math.round((free * step) / steps)
  );
}

/** Squares that cover the whole picture, the ones in the middle first. */
export function getParts(width: number, height: number): Part[] {
  const parts = getStarts(height).flatMap((originY) =>
    getStarts(width).map((originX) => ({
      originX,
      originY,
      width: Math.min(PART, width),
      height: Math.min(PART, height),
    }))
  );
  const fromMiddle = (part: Part) =>
    Math.hypot(
      part.originX + part.width / 2 - width / 2,
      part.originY + part.height / 2 - height / 2
    );
  return parts.sort((one, other) => fromMiddle(one) - fromMiddle(other));
}

/** A receipt can have a second code, for example for a game of the shop. */
async function readCode(uri: string) {
  const codes = await inTime(scanFromURLAsync(uri, ['qr']));
  return codes.find(({ data }) => parseReceipt(data) !== null)?.data ?? null;
}

/** Opens a picture, or only a part of it. A whole one takes 48 MB of memory until `release`. */
async function open(source: string | ImageRef, part?: Part) {
  const work = ImageManipulator.manipulate(source);
  try {
    return await inTime((part ? work.crop(part) : work).renderAsync());
  } finally {
    work.release();
  }
}

/** Saves a part as a picture of its own, because the reader takes only files. */
async function cut(picture: ImageRef, part: Part) {
  const piece = await open(picture, part);
  try {
    const { uri } = await inTime(piece.saveAsync({ format: SaveFormat.JPEG, compress: 0.95 }));
    return uri;
  } finally {
    piece.release();
  }
}

/**
 * Takes a picture and gives the QR code of the receipt in it, or null. The reader of Google misses
 * a code that is small in the picture, so after the whole picture it gets one part after another.
 * Everything is deleted at once, also when nothing could be read.
 */
export async function takeReceiptCode(camera: CameraView, isWanted: () => boolean) {
  const photo = await inTime(
    camera.takePictureAsync({
      quality: 0.9,
      shutterSound: false,
      // On a phone with little memory a smaller picture is better than none.
      maxDownsampling: 4,
    })
  );
  let picture: ImageRef | undefined;

  try {
    const code = await readCode(photo.uri);
    if (code) {
      return code;
    }

    picture = await open(photo.uri);
    for (const part of getParts(picture.width, picture.height)) {
      if (!isWanted()) {
        return null;
      }
      const uri = await cut(picture, part);
      try {
        const code = await readCode(uri);
        if (code) {
          return code;
        }
      } finally {
        tryToDelete(new File(uri));
      }
    }
    return null;
  } finally {
    picture?.release();
    tryToDelete(new File(photo.uri));
  }
}
