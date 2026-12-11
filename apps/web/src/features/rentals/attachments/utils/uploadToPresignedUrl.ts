interface IUploadOptions {
  contentType: string;
  onProgress?: (fraction: number) => void;
}

/**
 * PUTs a file straight to object storage through a presigned URL. Uses XHR
 * because fetch() can't report upload progress, and never sends the bearer
 * token: the signature in the URL is the only credential.
 */
export function uploadToPresignedUrl(
  url: string,
  file: Blob,
  { contentType, onProgress }: IUploadOptions,
) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", contentType);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error(`The upload was rejected (${xhr.status}).`));
    };
    xhr.onerror = () =>
      reject(
        new Error("The upload failed. Check your connection and try again."),
      );

    xhr.send(file);
  });
}
