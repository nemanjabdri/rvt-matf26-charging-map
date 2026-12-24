import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { readFile, readdir } from "node:fs/promises";
import { extname, join } from "node:path";
import { execFileSync } from "node:child_process";

const BUCKET_NAME = "ev-chargers-web-local";

const s3 = new S3Client({
    region: "us-east-1",
    endpoint: process.env.AWS_ENDPOINT_URL || "http://localhost:4566",
    forcePathStyle: true,
    credentials: {
        accessKeyId: "test",
        secretAccessKey: "test"
    }
});

const contentTypes = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "text/javascript"
};

const files = await readdir("web");

for (const file of files) {
    const body = await readFile(join("web", file));

    await s3.send(new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: file,
        Body: body,
        ContentType: contentTypes[extname(file)]
    }));

    console.log(`Uploaded: ${file}`);
}

const output = execFileSync("npm", ["run", "url", "--silent"], {
    encoding: "utf8"
});

const apiUrl = output.match(/http:\/\/[a-f0-9]+\.execute-api\.localhost:4566/i)?.[0];

if (!apiUrl) {
    throw new Error("API adresa nije pronadjena.");
}

const websiteUrl = `http://${BUCKET_NAME}.s3-website.localhost:4566`;

console.log(`${websiteUrl}/index.html?api=${encodeURIComponent(apiUrl)}`);