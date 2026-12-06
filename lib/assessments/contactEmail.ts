import { QR_METHODS, type ContactDetails } from "./contactDetails";

/** Use the validated upload bytes, not public or expiring storage URLs. */
export function buildContactQRAttachments(
  details: ContactDetails,
  images: Record<string, { bytes: Buffer; type: string; extension: string }>
) {
  return QR_METHODS.flatMap((method) => {
    if (details[method]?.mode !== "qr") return [];
    const image = images[method];
    if (!image) throw new Error("Validated contact QR image is missing.");
    return [{
      filename: `${method}-qr.${image.extension}`,
      content: image.bytes.toString("base64"),
      contentType: image.type,
    }];
  });
}
