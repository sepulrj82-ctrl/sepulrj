import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  OnChanges,
  SimpleChanges,
  Output,
  OnDestroy,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FileUploadControl, FileUploadModule } from "@iplab/ngx-file-upload";
import { HttpClient } from "@angular/common/http";
import { environment } from "../../../../../environments/environment";
import { FileUploadDto } from "../../../../@services/gen";
import { maxFileSizeValidator } from "../../../../core/validators/max-file-size-validator";
import { TranslatePipe } from "@ngx-translate/core";

/**
 * Represents one file that is already on the server.
 * dto.publicLink is the URL (e.g. downloadByEntryID?entryId=12345) that returns the raw file blob.
 * dto.fileName should be either a property your backend returns (e.g. original filename),
 * or you can parse it out of publicLink if you prefer.
 */
interface ExistingEntry {
  type: "existing";
  dto: FileUploadDto;
  uploading: boolean;
}

/**
 * Represents one newly selected File object.
 * previewUrl = URL.createObjectURL(file) if the file is an image, else empty string.
 */
interface PreviewEntry {
  type: "new";
  file: File;
  previewUrl: string;
  uploading: boolean;
}

export interface UploadResultPayload {
  fileUploadDto: FileUploadDto;
  data: any;
}

/** Unified union of both kinds of entries */
type UnifiedEntry = ExistingEntry | PreviewEntry;

@Component({
  selector: "app-file-upload",
  standalone: true,
  imports: [CommonModule, FileUploadModule, TranslatePipe],
  templateUrl: "./file-upload.component.html",
  styleUrls: ["./file-upload.component.scss"],
})
export class FileUploadComponent implements OnInit, OnChanges, OnDestroy {
  showFileUpload = true;

  @Input() data?: any;
  /**
   * Allowed file types, e.g. "image/*" or ".pdf,image/*".
   * We pass this to `control.acceptFiles(...)`.
   */
  @Input() acceptFiles: string = "image/*";

  /**
   * true = allow multiple files; false = only single file at a time.
   * We pass this to `control.multiple(...)`.
   */
  @Input() multiple: boolean = false;

  @Input() isRequired: boolean = false;

  /**
   * Array of previously uploaded files (their DTOs) if you're editing an existing record.
   * FileUploadDto must contain at least:
   *   entryId: number,
   *   publicLink: string,
   *   fileName?: string   <-- (optional, but recommended so we can show the original filename).
   *
   * If multiple === false, we only keep the first element.
   */
  @Input() existingFiles: FileUploadDto[] = [];

  /**
   * Fired whenever a new upload completes successfully.
   * Parent receives FileUploadDto (with entryId, publicLink, fileName).
   */
  @Output() uploadResult = new EventEmitter<UploadResultPayload>();

  /**
   * Fired whenever the user removes an existing file (so that the parent can delete it server‐side).
   * Parent receives the FileUploadDto of the removed file.
   */
  @Output() removedExisting = new EventEmitter<FileUploadDto>();

  /** The `@iplab/ngx-file-upload` control used for drag/drop or file‐picker. */
  control = new FileUploadControl();

  /**
   * Holds all “existing” files (DTOs from the server), each with an `uploading` flag.
   * In single‐mode, this array length ≤ 1; in multi‐mode, it can be larger.
   */
  existingEntries: ExistingEntry[] = [];

  /**
   * Holds “new preview” entries (for any File objects currently selected in `control.value`).
   * Each entry has an object URL to show a thumbnail if it’s an image.
   */
  previewList: PreviewEntry[] = [];

  /**
   * We keep track of the last `File[]` that came out of `control.value`, so that
   * when `valueChanges` fires we can diff and find only the newly added files.
   */
  private prevFiles: File[] = [];

  fileUploadKey = 0;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.resetFileUploadComponent();
    // 1) Configure accept + multiple on the control
    this.control.acceptFiles(this.acceptFiles);
    this.control.multiple(this.multiple);

    // 2) Attach a “max file size” validator (5 MB here)
    const FIVE_MB = 5 * 1024 * 1024;
    this.control.setValidators(maxFileSizeValidator(FIVE_MB));

    // 3) Seed existingEntries from @Input() existingFiles
    if (this.multiple) {
      this.existingEntries = this.existingFiles.map((dto) => ({
        type: "existing",
        dto,
        uploading: false,
      }));
    } else {
      if (this.existingFiles.length > 0) {
        this.existingEntries = [
          { type: "existing", dto: this.existingFiles[0], uploading: false },
        ];
      }
    }

    // 4) Listen for changes to control.value (the raw File[] array)
    this.control.valueChanges.subscribe((files: File[]) => {
      // Rebuild previewList (object URLs + uploading=false initially)
      this.rebuildPreviews(files);

      // Compute which File objects were just added
      const addedFiles = files.filter((f) => !this.prevFiles.includes(f));
      // Update prevFiles to the new baseline
      this.prevFiles = files.slice();

      // Immediately upload only the newly added files (if any) and if valid
      if (addedFiles.length && this.control.valid) {
        this.uploadNewFiles(addedFiles);
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    // If parent changes `existingFiles` at runtime, re‐sync existingEntries
    if (changes["existingFiles"] && Array.isArray(this.existingFiles)) {
      if (this.multiple) {
        this.existingEntries = this.existingFiles.map((dto) => ({
          type: "existing",
          dto,
          uploading: false,
        }));
      } else {
        if (this.existingFiles.length > 0) {
          this.existingEntries = [
            { type: "existing", dto: this.existingFiles[0], uploading: false },
          ];
        } else {
          this.existingEntries = [];
        }
      }
    }
  }

  ngOnDestroy(): void {
    // Revoke any object URLs created for previewList
    this.revokeAllPreviews();
  }

  /**
   * Combine `existingEntries` + `previewList` into one array for the template loop.
   * The template does: *ngFor="let entry of allEntries"
   */
  get allEntries(): UnifiedEntry[] {
    return [...this.existingEntries];
  }

  /**
   * Return true if there is at least one file anywhere (server‐side OR newly selected).
   * Used to decide whether to show the “You must select at least one file.” error.
   */
  get hasAnyFile(): boolean {
    const newCount = (this.control.value ?? []).length;
    return this.existingEntries.length + newCount > 0;
  }

  /**
   * Upload only the newly added files. In single‐mode, we only keep the last one.
   * Each upload:
   *   a) Insert a placeholder in existingEntries with uploading=true
   *   b) POST to the backend
   *   c) On success, replace placeholder with the real DTO
   *   d) Emit uploadResult(dto)
   *   e) On error, remove placeholder
   */
  private uploadNewFiles(files: File[]): void {
    // If `multiple === false`, only upload the very last file in `files`
    const toUpload = this.multiple ? files : [files[files.length - 1]];

    toUpload.forEach((file) => {
      // 1) Create a placeholder that shows a spinner
      const placeholder: ExistingEntry = {
        type: "existing",
        dto: { entryId: "", publicLink: "" },
        uploading: true,
      };

      if (this.multiple) {
        // Append placeholder (multiple‐mode)
        this.existingEntries.push(placeholder);
      } else {
        // Single‐mode: replace existingEntries entirely with the placeholder
        this.existingEntries = [placeholder];
      }

      // 2) Build FormData and POST
      const formData = new FormData();
      formData.append("file", file);

      const api = environment.apiUrl + "/common/fileUpload";
      console.log(file);
      this.http.post<FileUploadDto>(api, formData).subscribe({
        next: (res) => {
          if (this.multiple) {
            // Find & replace placeholder in multiple mode
            const idx = this.existingEntries.indexOf(placeholder);
            if (idx !== -1) {
              this.existingEntries[idx] = {
                type: "existing",
                dto: res,
                uploading: false,
              };
            } else {
              // Fallback: append
              this.existingEntries.push({
                type: "existing",
                dto: res,
                uploading: false,
              });
            }
          } else {
            // Single‐mode: overwrite with exactly this one entry
            this.existingEntries = [
              { type: "existing", dto: res, uploading: false },
            ];
          }

          // 3) Notify parent of the upload result
          const uploadResult: UploadResultPayload = {
            fileUploadDto: res,
            data: this.data,
          };

          this.uploadResult.emit(uploadResult);

          // 4) In single mode, clear the control so the next pick replaces
          this.control.clear();
          this.prevFiles = [];
          this.resetFileUploadComponent();
        },
        error: () => {
          this.control.clear();
          this.prevFiles = [];
          // On error, remove placeholder
          const idx = this.existingEntries.indexOf(placeholder);
          if (idx !== -1) {
            this.existingEntries.splice(idx, 1);
          }

          this.resetFileUploadComponent();
        },
      });
    });
  }

  /**
   * Rebuilds `previewList` from the raw File[] array. Each preview entry has:
   *   - previewUrl = URL.createObjectURL(file) if image, else empty string
   *   - uploading = false (we only toggle it to true while we send the POST)
   */
  private rebuildPreviews(files: File[]): void {
    // Revoke old object URLs
    this.revokeAllPreviews();
    // Clear
    this.previewList = [];
    for (const file of files) {
      let url = "";
      if (file.type.startsWith("image/")) {
        url = URL.createObjectURL(file);
      }
      this.previewList.push({
        type: "new",
        file,
        previewUrl: url,
        uploading: false,
      });
    }
  }

  /** Revoke every object URL we created to avoid memory leaks */
  private revokeAllPreviews(): void {
    for (const entry of this.previewList) {
      if (entry.previewUrl) {
        URL.revokeObjectURL(entry.previewUrl);
      }
    }
  }

  /**
   * Called by the template when user clicks “Remove” on any row.
   * If it’s an existing file, remove from existingEntries and emit removedExisting(dto).
   * If it’s a new preview, call control.removeFile(file), which in turn rebuilds previewList.
   */
  onRemoveEntry(entry: UnifiedEntry): void {
    console.log("hajhsajs");
    if (entry.type === "existing") {
      // Remove from existingEntries
      this.existingEntries = this.existingEntries.filter(
        (e) => e.dto.entryId !== entry.dto.entryId,
      );
      console.log("hajhsajs");
      console.log(entry.dto);
      this.removedExisting.emit(entry.dto);
    } else {
      // Remove from previewList by removing it from the control

      this.control.removeFile(entry.file);
      // That triggers valueChanges → rebuildPreviews, so preview disappears
    }
  }

  /**
   * Return true if the URL ends in a common image extension (.png, .jpg, etc.).
   * Used to decide whether to show the <img> thumbnail or a generic icon.
   */
  isImageFile(url: string): boolean {
    const lower = url.toLowerCase();
    return (
      lower.endsWith(".png") ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      lower.endsWith(".gif") ||
      lower.endsWith(".webp") ||
      lower.endsWith(".bmp")
    );
  }

  /**
   * Extract just the filename from the publicLink. For instance:
   *   "https://server/downloadByEntryID?entryId=12345&fileName=foo.png" → "foo.png"
   * If your FileUploadDto already has a `fileName` property, return that instead:
   *   return entry.dto.fileName;
   */
  /**
   * Given a publicLink URL (e.g. "https://.../downloadByEntryID?entryId=112233"),
   * try to extract a friendly name. We look for either:
   *   • A "fileName" query param (if your backend ever adds one).
   *   • Otherwise, an "entryId" query param → "File_<entryId>".
   *   • If neither exists, we fall back to truncating the link.
   */
  getFileName(dto: FileUploadDto): string {
    try {
      // Build a URL object so we can parse query parameters
      const urlObj = new URL(dto.publicLink);

      // 1) If there's a fileName param, return that directly
      const fileNameParam = urlObj.searchParams.get("fileName");
      if (fileNameParam) {
        return fileNameParam;
      }

      // 2) Otherwise, if there's an entryId param, use "File_<entryId>"
      const entryIdParam = urlObj.searchParams.get("entryId");
      if (entryIdParam) {
        return `File_${entryIdParam}`;
      }

      // 3) Fallback: strip off protocol/host and show only path + last segment
      //    e.g. "https://server/downloadByEntryID" → "downloadByEntryID"
      const pathname = urlObj.pathname; // e.g. "/lf/api/downloadByEntryID"
      const segments = pathname.split("/").filter((seg) => seg);
      return segments.length > 0
        ? segments[segments.length - 1]
        : dto.publicLink;
    } catch {
      // If URL parsing fails for any reason, just show the raw publicLink (truncated)
      const raw = dto.publicLink;
      return raw.length > 30 ? raw.slice(0, 30) + "…" : raw;
    }
  }

  /**
   * If any newly‐picked file is too large, this returns:
   *   { maxAllowed: number, actualSize: number, fileName: string }
   * Otherwise null. Used to show the “max file size” error.
   */
  get fileSizeError(): {
    maxAllowed: number;
    actualSize: number;
    fileName: string;
  } | null {
    const allErrors = this.control.getError() ?? [];
    for (const e of allErrors) {
      if ((e as any).maxFileSize) {
        return (e as any).maxFileSize;
      }
    }
    return null;
  }

  resetFileUploadComponent() {
    this.showFileUpload = false;
    setTimeout(() => (this.showFileUpload = true), 0); // or use 100ms if needed
  }

  onFileChange($event: Event) {
    const target = $event.target as HTMLInputElement;
    console.log("onFileChange", target.files);
    if (target.files?.length) {
      this.control.addFiles(target.files);
    }
  }

  openLink(link: string) {
    window.open(link, "_blank");
  }
}
