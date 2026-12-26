import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const toBuffer = async (value: unknown) => {
  if (value instanceof ArrayBuffer) {
    return Buffer.from(value);
  }
  if (ArrayBuffer.isView(value)) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }
  if (value instanceof Blob) {
    return Buffer.from(await value.arrayBuffer());
  }
  if (typeof value === "string") {
    return Buffer.from(value);
  }
  throw new Error("Unsupported dev media body");
};

/**
 * Local development stand in for the R2 MEDIA_BUCKET binding. Only the
 * `put` and `get` calls the app uses are implemented. Never used in Workers.
 */
export const createDevMediaBucket = (
  rootDir = process.env.DEV_MEDIA_DIR ??
    path.join(tmpdir(), "callcastlecare-dev-media")
) => {
  const resolve = (key: string) => {
    const target = path.resolve(rootDir, key);
    if (!target.startsWith(path.resolve(rootDir) + path.sep)) {
      throw new Error("Invalid media key");
    }
    return target;
  };

  const bucket = {
    async get(key: string) {
      try {
        const target = resolve(key);
        const [data, meta] = await Promise.all([
          readFile(target),
          readFile(`${target}.meta.json`, "utf-8").catch(() => "{}"),
        ]);
        let httpMetadata: { contentType?: string } = {};
        try {
          httpMetadata = JSON.parse(meta) as { contentType?: string };
        } catch {
          httpMetadata = {};
        }
        return {
          body: new Blob([data]).stream(),
          httpMetadata,
          size: data.byteLength,
        };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          return null;
        }
        throw error;
      }
    },
    async put(
      key: string,
      value: unknown,
      options?: { httpMetadata?: { contentType?: string } }
    ) {
      const target = resolve(key);
      await mkdir(path.dirname(target), { mode: 0o700, recursive: true });
      await writeFile(target, await toBuffer(value), { mode: 0o600 });
      await writeFile(
        `${target}.meta.json`,
        JSON.stringify(options?.httpMetadata ?? {}),
        { mode: 0o600 }
      );
      return { key };
    },
  };

  return bucket as unknown as R2Bucket;
};
