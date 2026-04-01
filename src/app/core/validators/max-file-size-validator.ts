// src/app/validators/max-file-size.validator.ts

import {
  ValidatorFn,
  ValidationErrors,
  FileUploadControl,
} from "@iplab/ngx-file-upload";

/**
 * Returns a ValidatorFn that inspects control.value (File[]),
 * and if any file is larger than maxBytes, returns a ValidationErrors object
 * of the form { maxFileSize: { maxAllowed, actualSize, fileName } }.
 */
export function maxFileSizeValidator(maxBytes: number): ValidatorFn {
  return (control: FileUploadControl): ValidationErrors | null => {
    const files: File[] = control.value ?? [];
    if (!files.length) {
      return null;
    }

    // Find the first file that exceeds maxBytes
    const tooBig = files.find((f) => f.size > maxBytes);
    if (tooBig) {
      return {
        maxFileSize: {
          maxAllowed: maxBytes,
          actualSize: tooBig.size,
          fileName: tooBig.name,
        },
      };
    }

    return null;
  };
}
