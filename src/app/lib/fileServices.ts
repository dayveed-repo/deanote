import { v4 as uuidv4 } from "uuid";
import cloudinary from "../config/cloudinary";
import fs from "fs";
import path from "path";
import PDFParser from "pdf2json";

export function convertFilePathToBase64(filePath: string): string {
  const fileBuffer = fs.readFileSync(filePath);
  let fileString = fileBuffer.toString("base64");

  return `data:text/plain;base64,${fileString}`;
}

export const convertTextToFile = (text: string, filename: string): string => {
  const dirPath = path.join(__dirname, "tmp");
  const filePath = path.join(dirPath, filename); // Safe for serverless platforms too

  // check existing dir
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath);
  }

  fs.writeFileSync(filePath, text);
  return filePath;
};

// Upload a base64/data-url file to Cloudinary and return its public ID + URL
export const uploadFileToCloudinary = async (
  fileName: string,
  fileBase64: string
) => {
  if (!fileName || !fileBase64) {
    return { error: "Filename or File base64 is required." };
  }

  const uniqueId = uuidv4();
  const publicId = `${fileName.toLowerCase().replaceAll(" ", "_")}_${uniqueId}`;

  try {
    const result = await cloudinary.uploader.upload(fileBase64, {
      folder: "deanote_files",
      public_id: publicId,
      resource_type: "auto",
    });

    return { fileRef: result.public_id, fileUrl: result.secure_url };
  } catch (error) {
    return {
      error: "Failed to upload file to Cloudinary: " + getCloudinaryError(error),
    };
  }
};

// Cloudinary throws plain objects ({ message, http_code } or { error: {...} }),
// so `"" + error` prints "[object Object]". Pull out the readable message.
export const getCloudinaryError = (error: unknown): string => {
  if (typeof error === "string") return error;
  const e = error as {
    message?: string;
    error?: { message?: string };
  } | null;
  return (
    e?.message ||
    e?.error?.message ||
    (error ? JSON.stringify(error) : "Unknown error")
  );
};

type CloudinaryResourceType = "image" | "raw" | "video";

// `destroy` needs the real resource type ("auto" is upload-only). The type is
// part of every Cloudinary delivery URL (…/<type>/upload/…), so read it from
// the stored fileUrl instead of adding a new field to the Note schema.
const getResourceTypeFromUrl = (
  fileUrl?: string
): CloudinaryResourceType | null => {
  const match = fileUrl?.match(/\/(image|raw|video)\/upload\//);
  return match ? (match[1] as CloudinaryResourceType) : null;
};

// Remove file from Cloudinary. Pass the file's URL so the right resource type
// is used; without it every type is tried in turn.
export const deleteFileRefInBucket = async (
  fileRef: string | undefined,
  fileUrl?: string
) => {
  if (!fileRef) return { error: "Cloudinary file reference is required" };

  const knownType = getResourceTypeFromUrl(fileUrl);
  const typesToTry: CloudinaryResourceType[] = knownType
    ? [knownType]
    : ["image", "raw", "video"];

  try {
    for (const resourceType of typesToTry) {
      const res = await cloudinary.uploader.destroy(fileRef, {
        resource_type: resourceType,
      });

      // "not found" means the file is already gone, which is fine for a delete
      if (res?.result === "ok" || (knownType && res?.result === "not found")) {
        return { success: true };
      }
    }

    // Tried every type and found nothing: nothing left to remove
    return { success: true };
  } catch (error) {
    const message = getCloudinaryError(error);
    console.log({ error: "Error deleting file from Cloudinary: " + message });
    return { error: "Error deleting file: " + message };
  }
};

export function extractFileInfo(base64String: string) {
  const [prefix, base64Data] = base64String.split(",");
  const mimeMatch = prefix.match(/data:(.*);base64/);

  if (!mimeMatch || !base64Data) {
    return {
      error: "Invalid base64 string format",
    };
  }

  const mimeType = mimeMatch[1];
  const sizeInBytes =
    (base64Data.length * 3) / 4 -
    (base64Data.endsWith("==") ? 2 : base64Data.endsWith("=") ? 1 : 0);

  return {
    mimeType,
    sizeInBytes,
  };
}

export async function extractPDFText(arrayBuffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const pdfParser = new PDFParser();

    pdfParser.on("pdfParser_dataError", (errData) => {
      reject(errData.parserError);
    });

    pdfParser.on("pdfParser_dataReady", (pdfData) => {
      const text = pdfData.Pages.map((page) =>
        page.Texts.map((t) =>
          decodeURIComponent(t.R.map((r) => r.T).join(""))
        ).join(" ")
      ).join("\n\n");
      resolve(text);
    });

    pdfParser.parseBuffer(arrayBuffer);
  });
}
