import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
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
