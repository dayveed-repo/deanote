import { isValidURL, normalizeUrl } from "../helper";
import {
  deleteFileRefInBucket,
  extractFileInfo,
  uploadFileToCloudinary,
} from "./fileServices";
import { LinkError, extractTextFromLink } from "./linkService";
import Note from "../models/Note";
import { dbConnect } from "./db";

export const processNoteLink = async (link: string, title: string) => {
  try {
    if (!link) return { error: "Link is required" };
    if (!title) return { error: "Title is required" };

    const url = normalizeUrl(link);

    if (!isValidURL(url)) {
      return { error: "Link must be a valid URL" };
    }

    const refinedTitle = title.toLowerCase().trim().replaceAll(" ", "_");

    const extractedText = await extractTextFromLink(url);

    // Upload straight from memory: no temp file on disk
    const base64OfFile = `data:text/plain;base64,${Buffer.from(
      extractedText,
      "utf8"
    ).toString("base64")}`;
    const extractedFileInfo = extractFileInfo(base64OfFile);

    const uploadedFile = await uploadFileToCloudinary(
      refinedTitle,
      base64OfFile
    );

    if (uploadedFile?.error) {
      return { error: uploadedFile.error };
    }

    return {
      success: true,
      fileUrl: uploadedFile.fileUrl,
      fileRef: uploadedFile.fileRef,
      mimeType: extractedFileInfo.mimeType,
      sizeInBytes: extractedFileInfo.sizeInBytes,
    };
  } catch (error) {
    // LinkError messages are written for users ("couldn't read enough text…")
    if (error instanceof LinkError) {
      return { error: error.message };
    }

    console.log({ error: "Error occured in link process service " + error });
    return { error: "Error occured in link process service" };
  }
};

export const processNoteDocument = async (
  fileBase64: string,
  title: string
) => {
  try {
    const fileData = extractFileInfo(fileBase64);
    if (fileData.error) {
      return { error: fileData.error };
    }

    const fileInfo = {
      fileType: fileData.mimeType || "",
      fileSizeInBytes: fileData.sizeInBytes || 0,
    };

    if (fileInfo.fileSizeInBytes > 10 * 1024 * 1024) {
      return { error: "File size exceeds the maximum limit of 10MB" };
    }

    // Upload file to Cloudinary
    const uploadedFile = await uploadFileToCloudinary(title, fileBase64);

    if (uploadedFile?.error) {
      return { error: uploadedFile.error };
    }

    return {
      success: true,
      fileUrl: uploadedFile.fileUrl,
      fileRef: uploadedFile.fileRef,
      fileType: fileInfo.fileType,
      sizeInBytes: fileInfo.fileSizeInBytes,
    };
  } catch (error) {
    console.log({ error: "Error occured in link process service " + error });
    return { error: "Error occured in document process service" };
  }
};

export const deleteNote = async (noteId: string) => {
  try {
    if (!noteId) {
      return { error: "Note Id is missing" };
    }

    await dbConnect();

    const note = await Note.findById(noteId);

    if (!note || !note._id) {
      return { error: "Note not found" };
    }

    if (note.type === "link" || note.type === "document") {
      const deletedRes = await deleteFileRefInBucket(
        note?.fileRef,
        note?.fileUrl
      );

      if (deletedRes.error) {
        return { error: "An error occured while deleting file ref" };
      }
    }

    const response = await Note.deleteOne({ _id: noteId });
    if (response.deletedCount) {
      return { success: true };
    }

    return { error: "Failed to delete note" };
  } catch (error) {
    return { error: "An error occured while deleting Note: " + error };
  }
};
