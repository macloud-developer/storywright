import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { S3StorageAdapter, type S3StorageAdapterConfig } from "../src/index.js";

const baseConfig: S3StorageAdapterConfig = {
  bucket: "vrt",
  prefix: "storywright/baselines",
  region: "us-east-1",
  compression: "none",
};

function clientOf(adapter: S3StorageAdapter): S3Client {
  return (adapter as unknown as { client: S3Client }).client;
}

describe("S3StorageAdapter — client options", () => {
  it("uses the default AWS endpoint when none is configured", () => {
    const client = clientOf(new S3StorageAdapter(baseConfig));

    expect(client.config.endpoint).toBeUndefined();
    expect(client.config.forcePathStyle).toBe(false);
  });

  it("passes endpoint and forcePathStyle for S3-compatible storage", async () => {
    const client = clientOf(
      new S3StorageAdapter({
        ...baseConfig,
        endpoint: "http://localhost:9000",
        forcePathStyle: true,
      }),
    );

    expect(client.config.forcePathStyle).toBe(true);
    const endpoint = await client.config.endpoint?.();
    expect(endpoint).toMatchObject({ protocol: "http:", hostname: "localhost", port: 9000 });
  });
});

describe("S3StorageAdapter — server-side encryption", () => {
  let sourceDir: string;
  const sent: unknown[] = [];

  beforeEach(() => {
    sourceDir = fs.mkdtempSync(path.join(os.tmpdir(), "storywright-s3-"));
    fs.mkdirSync(path.join(sourceDir, "Button"));
    fs.writeFileSync(path.join(sourceDir, "Button", "button--primary-chromium.png"), "png");
    sent.length = 0;
    vi.spyOn(S3Client.prototype, "send").mockImplementation((command: unknown) => {
      sent.push(command);
      return Promise.resolve({});
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(sourceDir, { recursive: true, force: true });
  });

  async function uploadedObject(config: Partial<S3StorageAdapterConfig>) {
    await new S3StorageAdapter({ ...baseConfig, ...config }).upload({ branch: "main", sourceDir });
    const put = sent.find(
      (command): command is PutObjectCommand => command instanceof PutObjectCommand,
    );
    if (!put) throw new Error("no PutObjectCommand was sent");
    return put.input;
  }

  it("keeps AES256 as the default", async () => {
    const input = await uploadedObject({});

    expect(input.Key).toBe("storywright/baselines/main/Button/button--primary-chromium.png");
    expect(input.ServerSideEncryption).toBe("AES256");
    expect(input.SSEKMSKeyId).toBeUndefined();
  });

  it("sends no encryption header when disabled", async () => {
    const input = await uploadedObject({ serverSideEncryption: false });

    expect("ServerSideEncryption" in input).toBe(false);
  });

  it("uses a KMS key when configured", async () => {
    const input = await uploadedObject({
      serverSideEncryption: "aws:kms",
      kmsKeyId: "alias/vrt",
    });

    expect(input.ServerSideEncryption).toBe("aws:kms");
    expect(input.SSEKMSKeyId).toBe("alias/vrt");
  });

  it("ignores kmsKeyId unless KMS encryption is selected", async () => {
    const input = await uploadedObject({ kmsKeyId: "alias/vrt" });

    expect(input.ServerSideEncryption).toBe("AES256");
    expect(input.SSEKMSKeyId).toBeUndefined();
  });
});

describe("S3StorageAdapter — archives", () => {
  let root: string;
  const objects = new Map<string, Uint8Array>();

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "storywright-s3-"));
    objects.clear();
    vi.spyOn(S3Client.prototype, "send").mockImplementation((command: unknown) => {
      if (command instanceof PutObjectCommand) {
        objects.set(command.input.Key as string, command.input.Body as Uint8Array);
      } else if (command instanceof DeleteObjectsCommand) {
        for (const { Key } of command.input.Delete?.Objects ?? []) objects.delete(Key as string);
      } else if (command instanceof ListObjectsV2Command) {
        const { Prefix = "" } = command.input;
        const keys = [...objects.keys()].filter((key) => key.startsWith(Prefix));
        return Promise.resolve({ Contents: keys.map((Key) => ({ Key })) });
      } else if (command instanceof GetObjectCommand) {
        const body = objects.get(command.input.Key as string);
        return Promise.resolve({ Body: { transformToByteArray: () => Promise.resolve(body) } });
      }
      return Promise.resolve({});
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  function writeFiles(name: string, files: Record<string, Buffer>): string {
    const dir = path.join(root, name);
    for (const [file, content] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), content);
    }
    return dir;
  }

  function readFiles(dir: string): Record<string, Buffer> {
    const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true });
    return Object.fromEntries(
      files
        .filter((entry) => entry.isFile())
        .map((entry) => {
          const file = path.join(entry.parentPath, entry.name);
          return [path.relative(dir, file).replace(/\\/g, "/"), fs.readFileSync(file)];
        }),
    );
  }

  const files = {
    "Button/button--primary-chromium.png": Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 255]),
    "Forms/入力欄/input--empty-webkit.png": Buffer.alloc(300_000, 7),
    [`Long/${"a".repeat(120)}/story--${"b".repeat(120)}-chromium.png`]: Buffer.from("long"),
  };

  it.each(["zstd", "gzip"] as const)("restores the files uploaded with %s", async (compression) => {
    const adapter = new S3StorageAdapter({ ...baseConfig, compression });
    const destDir = path.join(root, "dest");

    await adapter.upload({ branch: "main", sourceDir: writeFiles("source", files) });
    await adapter.download({ branch: "main", destDir });

    expect(readFiles(destDir)).toEqual(files);
  });

  it("restores the files of every shard", async () => {
    const adapter = new S3StorageAdapter({ ...baseConfig, compression: "zstd" });
    const destDir = path.join(root, "dest");
    const shards = Object.entries(files).map(([file, content]) => ({ [file]: content }));

    for (const [i, shard] of shards.entries()) {
      await adapter.upload({
        branch: "main",
        shard: `${i + 1}/${shards.length}`,
        sourceDir: writeFiles(`source-${i}`, shard),
      });
    }
    await adapter.download({ branch: "main", destDir });

    expect(objects.size).toBe(shards.length);
    expect(readFiles(destDir)).toEqual(files);
  });

  it("rejects when an archive is truncated", async () => {
    const adapter = new S3StorageAdapter({ ...baseConfig, compression: "gzip" });
    await adapter.upload({ branch: "main", sourceDir: writeFiles("source", files) });
    const [key, body] = [...objects.entries()][0];
    const tarBuffer = gunzipSync(body);
    objects.set(key, gzipSync(tarBuffer.subarray(0, tarBuffer.length / 2)));

    await expect(
      adapter.download({ branch: "main", destDir: path.join(root, "dest") }),
    ).rejects.toThrow("TAR_BAD_ARCHIVE");
  });
});
