import {Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges, ViewChild,} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FileUploadModule } from "@iplab/ngx-file-upload";
import { FileUploadDto } from "../../../../@services/gen";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { environment } from "../../../../../environments/environment";
import { HttpClient } from "@angular/common/http";
import { Subject } from "rxjs";
import { takeUntil } from "rxjs/operators";
import Swal from "sweetalert2";
import { Router } from "@angular/router";
import { AuthService } from "@services/auth-service";



interface LSEntry {
  type: "existing";
  dto: Partial<FileUploadDto>;
  uploading: boolean;
}

export interface UploadResultPayload {
  fileUploadDto: FileUploadDto;
  data: any;
}

@Component({
  selector: "app-file-upload2",
  standalone: true,
  imports: [CommonModule, FileUploadModule, TranslatePipe],
  templateUrl: "./file-upload2.component.html",
  styleUrls: ["./file-upload2.component.scss"],
})
export class FileUpload2Component implements OnInit, OnChanges, OnDestroy {
  @Input() isRequired: boolean = true;
  @Input() doc: any = null;
  @Input() existingEntry: FileUploadDto = null;
  @Input() maxFileSizeMB: number = 10;
  @Input() disabled: boolean = false;
  @Input() acceptFiles = ".png, .jpg, .jpeg";
  typeLogin: "portal" | "kiosk" = "portal";
  kioskInstruction: string = "";
  showPreviewPopup: boolean = false;
  previewUrl: string | null = null;
  previewIsImage: boolean = false;
  private static globalScanLocked = false;
    private static anyCameraOn = false;
    cameraDone: boolean = false;


     get otherCameraOn(): boolean {
    // Kalau ada kamera lain ON dan INSTANCE ni bukan yang sedang ON
    return FileUpload2Component.anyCameraOn && !this.cameraConnected;
  }


  get scanLocked(): boolean {
    return FileUpload2Component.globalScanLocked;
  }

  private setScanLocked(val: boolean): void {
    FileUpload2Component.globalScanLocked = val;
  }



  @Input() dimensionHint: string = '1200px x 300px (4 : 1)';
  @Output() uploadedEvt = new EventEmitter<UploadResultPayload>();
  @Output() removedEvt = new EventEmitter<FileUploadDto>();

  @ViewChild("fileInputRef") fileInput: ElementRef<HTMLInputElement>;

  entry: LSEntry = null;

  multiple: boolean = false;
  isUploading: boolean = false;
  fileInputId: string = `fileInput-${Math.random().toString(36).substring(2, 9)}`;

    private cameraWs: WebSocket | null = null;
    cameraConnected: boolean = false;
    livePhotoSrc: string = "";
  snappedPhotoSrc: string | null = null;
    private pendingCameraUpload: boolean = false;
    private readonly cameraWsUrl = "ws://localhost:1818";
    private readonly base64Prefix = "data:image/jpeg;base64,";


  private destroy$ = new Subject<void>();

  constructor(
    private http: HttpClient,
    private translate: TranslateService,
    private cas: AuthService,
  ) {}

  ngOnInit(): void {
   let loginType: string | null = null;

  // Cuba guna getLoginType() kalau wujud
  if ((this.cas as any).getLoginType) {
    loginType = (this.cas as any).getLoginType();
  } else if ((this.cas as any).loginType) {
    // fallback kalau service expose property terus
    loginType = (this.cas as any).loginType;
  }

  // Set typeLogin untuk UI
  if (loginType === 'kiosk') {
    this.typeLogin = 'kiosk';
  } else {
    this.typeLogin = 'portal';
  }

  // 🔹 Text untuk kiosk (guna translation kalau ada key)
  const translated = this.translate.instant('inquiry.kioskInstruction');
  this.kioskInstruction =
    translated && translated !== 'inquiry.kioskInstruction'
      ? translated
      : 'Sila letak dokumen di ruang imbasan dan tekan Snap & Upload.';

  this.updateEntry();
}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['existingEntry']) {
            this.updateEntry();
        }
    }

    private updateEntry(): void {
  if (this.existingEntry) {
    this.entry = {
      type: "existing",
      dto: this.existingEntry,
      uploading: false,
    };

    this.cameraDone = !!this.existingEntry.publicLink;
  } else {
    this.entry = null;

    this.cameraDone = false;
  }
}

  ngOnDestroy(): void {
  this.destroy$.next();
  this.destroy$.complete();

  if (this.cameraWs) {
    try {
      this.cameraWs.close();
    } catch (e) {
      console.warn("Error closing WebSocket on destroy", e);
    }
    this.cameraWs = null;
  }

  // kalau component ni tengah pegang camera
  if (this.cameraConnected) {
    FileUpload2Component.anyCameraOn = false;
  }
}

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (!this.isValidFileSize(file)) {
      Swal.fire(
        this.translate.instant("error.title"),
        this.translate.instant("inquiry.fileTooLarge", {
          maxSize: this.maxFileSizeMB,
        }),
        "error",
      );
      this.resetFileInput();
      return;
    }

    if (!this.isValidFileType(file)) {
      Swal.fire(
        this.translate.instant("error.title"),
        this.translate.instant("inquiry.invalidFileType"),
        "error",
      );
      this.resetFileInput();
      return;
    }

    if (!this.isValidFilename(file)) {
      Swal.fire(
        this.translate.instant("error.title"),
        this.translate.instant("inquiry.invalidFilename"),
        "error",
      );
      this.resetFileInput();
      return;
    }

    if (!this.isValidFilenameLength(file)) {
      Swal.fire(
        this.translate.instant("error.title"),
        this.translate.instant("inquiry.invalidFilenameLength"),
        "error",
      );
      this.resetFileInput();
      return;
    }

      if (file.type === "application/pdf") {
          this.isEncryptedPdf(file).then((isEncrypted) => {
              if (isEncrypted) {
                  Swal.fire(
                      this.translate.instant("error.title"),
                      this.translate.instant("inquiry.protectedFile"),
                      "error"
                  );
                  this.resetFileInput();
                  return;
              }

              this.upload(file);

          }).catch((err) => {
              console.error("Failed to check PDF encryption", err);
              Swal.fire(
                  this.translate.instant("error.title"),
                  this.translate.instant("inquiry.uploadFailed"),
                  "error"
              );
              this.resetFileInput();
          });

          return;
      }

    this.upload(file);
  }

  upload(file: File): void {
    this.entry = {
      type: "existing",
      dto: { filename: file.name, mimeType: file.type },
      uploading: true,
    };

    this.isUploading = true;

    const formData = new FormData();
    formData.append("file", file);

    const api = `${environment.apiUrl}/common/fileUpload`;

    this.http
      .post<FileUploadDto>(api, formData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
  this.entry = {
    type: "existing",
    dto: res,
    uploading: false,
  };

  this.cameraDone = true;
  this.isUploading = false;

  const uploadResult: UploadResultPayload = {
    fileUploadDto: res,
    data: this.doc,
  };

  this.uploadedEvt.emit(uploadResult);
  this.resetFileInput();
  this.snappedPhotoSrc = null;
this.livePhotoSrc = "";
this.cameraConnected = false;

  // 🔹 Auto tutup camera lepas upload
  if (this.cameraConnected) {
  this.stopCamera();
} else {
  this.setScanLocked(false);
}
},
        error: (err) => {
          console.error("Upload failed", err);
          Swal.fire(
            this.translate.instant("error.title"),
            this.translate.instant("inquiry.uploadFailed"),
            "error",
          );

          this.entry = null;
          this.isUploading = false;
          this.resetFileInput();

          if (this.cameraConnected) {
        this.stopCamera();
      }
        },
      });
  }

  removeItem(entry: LSEntry): void {
  this.removedEvt.emit(entry.dto as FileUploadDto);

  this.entry = null;

  this.cameraDone = false;

  this.snappedPhotoSrc = null;
  this.livePhotoSrc = "";
  this.cameraConnected = false;

  this.resetFileInput();
}

  private isImageFile(link: string, mimeType?: string): boolean {
  if (mimeType && mimeType.startsWith('image/')) {
    return true;
  }

  // fallback: check extension
  const lower = link.toLowerCase();
  return (
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.gif') ||
    lower.endsWith('.bmp') ||
    lower.endsWith('.webp')
  );
}

closePreviewPopup(): void {
  this.showPreviewPopup = false;
  this.previewUrl = null;
  this.previewIsImage = false;
}


  openLink(link: string, mimeType?: string): void {
  if (!link) {
    return;
  }

  // 🔹 Kalau kiosk → cuba buka dalam popup
  if (this.typeLogin === 'kiosk') {
    // Check kalau image
    const isImg = this.isImageFile(link, mimeType);

    if (isImg) {
      this.previewUrl = link;
      this.previewIsImage = true;
      this.showPreviewPopup = true;
      return;
    }

    // Kalau bukan image (contoh PDF), fallback: buka tab baru juga
    window.open(link, "_blank");
    return;
  }

  // 🔹 Mode portal / biasa → kekal buka tab baru
  window.open(link, "_blank");
}


  private resetFileInput(): void {
    if (this.fileInput?.nativeElement) {
      this.fileInput.nativeElement.value = "";
    }
  }

  private isValidFileSize(file: File): boolean {
    return file.size <= this.maxFileSizeMB * 1024 * 1024;
  }

  private isValidFileType(file: File): boolean {
    return file.type === "application/pdf" || file.type.startsWith("image/");
  }

  private isValidFilename(file: File) {
    return /^[a-zA-Z0-9._\- ]+$/.test(file.name);
  }

  private isValidFilenameLength(file: File) {
    return file.name && file.name.length <= 255;
  }

    private isEncryptedPdf(file: File): Promise<boolean> {
        if (file.type !== "application/pdf") {
            return Promise.resolve(false);
        }

        return file.arrayBuffer().then((buffer) => {
            const bytes = new Uint8Array(buffer);

            const pattern = new TextEncoder().encode("/Encrypt");
            const plen = pattern.length;
            const blen = bytes.length;

            outer: for (let i = 0; i <= blen - plen; i++) {
                for (let j = 0; j < plen; j++) {
                    if (bytes[i + j] !== pattern[j]) {
                        continue outer;
                    }
                }
                return true;
            }

            return false;
        });
    }


    startCamera(): void {
      this.cameraDone = false;
  // reset state local
  this.snappedPhotoSrc = null;
  this.livePhotoSrc = "";
  this.pendingCameraUpload = false;

  // kalau ada WS lama, tutup dulu
  if (this.cameraWs && this.cameraWs.readyState === WebSocket.OPEN) {
    try {
      this.cameraWs.close();
    } catch (e) {
      console.warn("Error closing old WebSocket", e);
    }
    this.cameraWs = null;
  }

  const ws = new WebSocket(this.cameraWsUrl);
  this.cameraWs = ws;

  ws.onerror = (event) => {
    console.error("Camera WebSocket error", event);
    this.cameraConnected = false;
    this.livePhotoSrc = "";
    FileUpload2Component.anyCameraOn = false;   // 🔹 kamera global OFF
    Swal.fire(
      this.translate.instant("error.title"),
      "Gagal sambung kamera. Pastikan program kamera sedang berjalan.",
      "error"
    );
  };

  ws.onopen = () => {
    console.log("Camera WebSocket connected");
    this.cameraConnected = true;
    this.pendingCameraUpload = false;
    FileUpload2Component.anyCameraOn = true;    // 🔹 kamera global ON

    this.sendCameraCommand("bStopPlay()");
    this.sendCameraCommand("bStartPlayRotate(90)");

    this.setExposurePreset(2);
    this.setBrightnessPreset(2);
    this.setContrastPreset(2);
  };

  ws.onclose = () => {
    console.log("Camera WebSocket closed");
    this.cameraConnected = false;
    this.livePhotoSrc = "";
    FileUpload2Component.anyCameraOn = false;   // 🔹 kamera global OFF
  };

  ws.onmessage = (event) => {
    this.handleCameraMessage(event.data);
  };
}



    stopCamera(): void {
  this.pendingCameraUpload = false;

  this.sendCameraCommand("bStopPlay()");

  this.cameraConnected = false;
  this.livePhotoSrc = "";
  // kalau tak guna snap di tempat lain:
  // this.snappedPhotoSrc = null;

  FileUpload2Component.anyCameraOn = false;   // 🔹 kamera global OFF
}

    private sendCameraCommand(cmd: string): void {
        if (!this.cameraWs || this.cameraWs.readyState !== WebSocket.OPEN) {
            console.warn("Camera WS not connected, cmd ignored:", cmd);
            return;
        }
        this.cameraWs.send(cmd);
    }

    private handleCameraMessage(data: string): void {
  if (data.indexOf("BeginbStartPlay") >= 0) {
    console.log(data.replace("BeginbStartPlay", "").replace("EndbStartPlay", ""));
    return;
  }

  if (data.indexOf("BeginbSaveJPG") >= 0) {
    console.log(data.replace("BeginbSaveJPG", "").replace("EndbSaveJPG", ""));
    return;
  }

  if (data.indexOf("BeginsGetBase64") >= 0) {
    const base64 = data
      .replace("BeginsGetBase64", "")
      .replace("EndsGetBase64", "");

    this.snappedPhotoSrc = this.base64Prefix + base64;

    if (this.pendingCameraUpload) {
      this.pendingCameraUpload = false;

      const file = this.base64ToFile(
        base64,
        this.generateCameraFilename(),
        "image/jpeg"
      );

      // 🔹 upload hasil snap
      this.upload(file);

      // 🔹 lepas snap & upload dipanggil, auto tutup kamera + free global lock
      if (this.cameraConnected) {
        this.stopCamera();
      }
    }

    return;
  }

  if (data.indexOf("BeginvSetCapturePin") >= 0) {
    console.log(data.replace("BeginvSetCapturePin", "").replace("EndvSetCapturePin", ""));
    return;
  }

  // live stream frame
  this.livePhotoSrc = this.base64Prefix + data;
}


    captureFromCamera(): void {
        if (!this.cameraConnected) {
            return;
        }
        this.pendingCameraUpload = true;
        this.sendCameraCommand("sGetBase64()");
    }

    private base64ToFile(base64: string, filename: string, mimeType: string): File {
        const byteString = atob(base64);
        const len = byteString.length;
        const bytes = new Uint8Array(len);

        for (let i = 0; i < len; i++) {
            bytes[i] = byteString.charCodeAt(i);
        }

        return new File([bytes], filename, { type: mimeType });
    }

    private generateCameraFilename(): string {
        const ts = new Date().toISOString().replace(/[:.]/g, "-");
        return `camera-${ts}.jpg`;
    }

  exposure = 50;
  brightness = 50;
  contrast = 50;

  setExposurePreset(level: 1 | 2 | 3): void {
    this.exposure = this.getPresetValue(level);
    this.sendCameraCommand(`vSetExposure(${this.exposure})`);
  }

  setBrightnessPreset(level: 1 | 2 | 3): void {
    this.brightness = this.getPresetValue(level);
    this.sendCameraCommand(`vSetBrightness(${this.brightness})`);
  }

  setContrastPreset(level: 1 | 2 | 3): void {
    this.contrast = this.getPresetValue(level);
    this.sendCameraCommand(`vSetContrast(${this.contrast})`);
  }

  private getPresetValue(level: 1 | 2 | 3): number {
  switch (level) {
    case 1: return 50;  // LOW
    case 2: return 70;  // NORMAL (DEFAULT)
    case 3: return 100;  // HIGH
  }
}

toggleCamera(): void {
  if (this.cameraConnected) {
    this.stopCamera();
  } else {
    this.startCamera();
  }
}

    setBrightnessOff(): void {
        this.brightness = 0;
        this.sendCameraCommand(`vSetBrightness(${this.brightness})`);
    }

}
