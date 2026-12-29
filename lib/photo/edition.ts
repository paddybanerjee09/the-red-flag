// One deadline covers two sequential xhigh passes and both exact counts.
// Leave distinct margins for decoding, HTTP delivery and browser processing.
export const personalProviderMs = 12 * 60_000;
export const personalJobMs = personalProviderMs + 75_000;
export const personalServerMs = personalJobMs + 5_000;
export const personalBrowserMs = personalServerMs + 5_000;

export const photoLimit = 5;
export const originalLimitMiB = 12;
export const fileByteLimit = originalLimitMiB * 1024 * 1024;
// Re-encoding changes image sizes. Budget the PNGs independently of the originals.
export const normalizedLimit = 60 * 1024 * 1024;
export const personalPngLimit = 20_000_000;
export const rejection = "This image could not be processed. Choose another still JPG, PNG or WebP.";
