// src/app/validators/required-file.validator.ts

import {
  ValidatorFn,
  ValidationErrors,
  FileUploadControl,
} from "@iplab/ngx-file-upload";

/**
 * ValidatorFn that returns { requiredFile: true } if control.value is empty (no files).
 */
export function requiredFileValidator(): ValidatorFn {
  return (control: FileUploadControl): ValidationErrors | null => {
    const files: File[] = control.value ?? [];
    return files.length === 0 ? { requiredFile: true } : null;
  };
}
