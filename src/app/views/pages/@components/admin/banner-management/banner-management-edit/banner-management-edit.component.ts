import { Component, ElementRef, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {DatePipe, NgClass, NgForOf, NgIf} from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import {ActivatedRoute, Router, RouterLink, RouterLinkActive} from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { AppMediaControllerService } from "../../../../../../@services/gen/api/appMediaController.service";
import { AppMediaDto } from "../../../../../../@services/gen/model/appMediaDto";
import { AppMediaCategoryDto } from "../../../../../../@services/gen/model/appMediaCategoryDto";
import { AppMediaModulDto } from "../../../../../../@services/gen/model/appMediaModulDto";
import { AppMediaDeviceDensityDto } from "../../../../../../@services/gen/model/appMediaDeviceDensityDto";
import { DragDropModule } from "@angular/cdk/drag-drop";
import {
  AppMedia,
  AppMediaCategory,
  AppMediaDetails,
  AppMediaModul,
  LSFileUploadDto,
  UpsertAnnouncementCommand,
  UpsertAppMediaCommand,
  UserDto,
} from "../../../../../../@services/gen";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import {NgbModal, NgbModalRef, NgbPagination, NgbTooltip} from "@ng-bootstrap/ng-bootstrap";
import { FileUploadComponent } from "../../../../@shared/file-upload/file-upload.component";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { FileUpload2Component } from "../../../../@shared/file-upload2/file-upload2.component";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";
import {SpinnerComponent} from "../../../../@shared/spinner/spinner.component";

@Component({
  selector: "app-banner-management-edit",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgIf,
    TranslatePipe,
    FormsModule,
    NgClass,
    DatePipe,
    BtnSpinnerComponent,
    DragDropModule,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    CardFooterComponent,
    NgbTooltip,
    AngularEditorModule,
    FileUploadComponent,
    FileUpload2Component,
    BtnProcessComponent,
    NgForOf,
    NgbPagination,
    RouterLink,
    RouterLinkActive,
    SpinnerComponent,
  ],
  templateUrl: "./banner-management-edit.component.html",
  styleUrl: "./banner-management-edit.component.scss",
})
export class BannerManagementEditComponent implements OnInit {
  @ViewChild('addBannerModal') addBannerModal: TemplateRef<any>;
  
  appMediaDto: AppMediaDto;
  id: string;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isEditMode = false;
  uploadedFile: File = null;
  allowedFileTypes = ["png", "jpg", "jpeg", "webp"];
  fileTooLarge = false;
  existingFilesDesktop: LSFileUploadDto;
  existingFilesThumbnail: LSFileUploadDto;
  existingFilesMobile: LSFileUploadDto;
  categories: AppMediaCategoryDto[] = [];
  selectedCategoryName: string = "";
  modules: AppMediaModulDto[] = [];
  selectedModuleId: string = "";
  orderBy: number = 0;
  selectedLanguage: string = "";
  deviceTypes: AppMediaDeviceDensityDto[] = [];
  selectedDeviceTypeId: number | null = null;
  timerValue: number = 3; // Default timer value in seconds
  
  // Modal form variables
  private modalRef: NgbModalRef | null = null;
  modalSelectedLanguage: string = "";
  modalSelectedDeviceTypeId: number | null = null;
  modalOrderBy: number = 0;
  modalExistingFilesDesktop: LSFileUploadDto;
  editorConfig: AngularEditorConfig = {
    editable: true,
    spellcheck: true,
    height: "200px",
    minHeight: "100px",
    maxHeight: "200px",
    width: "auto",
    minWidth: "0",
    translate: "yes",
    enableToolbar: true,
    showToolbar: true,
    placeholder: "Enter text here...",
    defaultParagraphSeparator: "",
    sanitize: false,
    toolbarPosition: "top",
    toolbarHiddenButtons: [
      ["fontSize"],
      [
        "undo",
        "redo",
        "strikeThrough",
        "subscript",
        "superscript",
        "indent",
        "outdent",
        "heading",
        "fontName",
      ],
      [
        "textColor",
        "backgroundColor",
        "customClasses",
        "insertImage",
        "insertVideo",
        "insertHorizontalRule",
        "removeFormat",
        "toggleEditorMode",
      ],
    ],
  };

  constructor(
      private router: Router,
      private route: ActivatedRoute,
      private alertService: SweetAlertService,
      protected httpClient: HttpClient,
      private tl: TranslateService,
      private appMediaService: AppMediaControllerService,
      public langService: LangService,
      private modalService: NgbModal,
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadDeviceTypes();
    // Don't load modules here - wait for category selection
      this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? params["id"] : null;
      if (this.id) {
        this.isEditMode = true;
        this.getAppMedia();
      } else {
        this.initUser();
      }
    });
  }

  loadCategories() {
    this.appMediaService.getAppMediaCategoryListGet().subscribe(
        (res) => {
          this.categories = res;
        },
        (error) => {
          console.log("Error loading categories", error);
        }
    );
  }

  loadModules(categoryId?: string, moduleIdToSelect?: string) {
    this.appMediaService.getAppMediaModulListGet(categoryId).subscribe(
        (res) => {
          this.modules = res;
          console.log("Modules loaded for category:", categoryId, "Modules:", res);
          // After modules are loaded, set selectedModuleId if provided
          if (moduleIdToSelect && this.modules.length > 0) {
            // Check if the moduleId exists in the loaded modules
            const moduleExists = this.modules.some(mod => mod.id === moduleIdToSelect);
            console.log("Setting selectedModuleId:", moduleIdToSelect, "Exists:", moduleExists);
            if (moduleExists) {
              this.selectedModuleId = moduleIdToSelect;
            } else {
              console.warn("Module ID not found in loaded modules:", moduleIdToSelect, "Available modules:", this.modules.map(m => m.id));
            }
          }
        },
        (error) => {
          console.log("Error loading modules", error);
        }
    );
  }

  loadDeviceTypes() {
    this.appMediaService.getAppMediaDeviceDensityListGet().subscribe(
        (res) => {
          console.log("Device types loaded:", res);
          this.deviceTypes = res || [];
        },
        (error) => {
          console.error("Error loading device types", error);
          this.deviceTypes = [];
        }
    );
  }

  onCategoryChange() {
    // Reload modules when category changes - filter by selected categoryId
    if (this.selectedCategoryName) {
      this.loadModules(this.selectedCategoryName);
    } else {
      // If no category selected, clear modules
      this.modules = [];
    }
    // Reset selected module when category changes
    this.selectedModuleId = "";
  }

  onModuleChange() {
    // Optional: Add any logic when module changes
  }

  getDeviceTypeDisplay(device: AppMediaDeviceDensityDto): string {
    if (!device) return '';
    const name = device.description || device.label || '';
    const dimensions = device.widthPx && device.heightPx 
      ? ` : ${device.widthPx} x ${device.heightPx}` 
      : '';
    return name + dimensions;
  }

  getSelectedDeviceTypeDisplay(): string {
    if (!this.selectedDeviceTypeId || !this.deviceTypes || this.deviceTypes.length === 0) {
      return '-';
    }
    const device = this.deviceTypes.find(d => d.id === this.selectedDeviceTypeId);
    return device ? this.getDeviceTypeDisplay(device) : '-';
  }

  getDeviceTypeDisplayById(deviceDensityId: number): string {
    if (!deviceDensityId || !this.deviceTypes || this.deviceTypes.length === 0) {
      return '-';
    }
    const device = this.deviceTypes.find(d => d.id === deviceDensityId);
    return device ? this.getDeviceTypeDisplay(device) : '-';
  }

  incrementOrderBy() {
    this.orderBy = (this.orderBy || 0) + 1;
  }

  decrementOrderBy() {
    if (this.orderBy > 0) {
      this.orderBy = this.orderBy - 1;
    }
  }

  incrementTimer() {
    this.timerValue = (this.timerValue || 1) + 1;
  }

  decrementTimer() {
    if (this.timerValue > 1) {
      this.timerValue = this.timerValue - 1;
    }
  }

  initUser() {
    this.appMediaDto = {} as AppMediaDto;
    this.orderBy = 0;
    this.selectedLanguage = "";
    this.selectedDeviceTypeId = null;
    this.timerValue = 3;
  }

  getAppMedia() {
    this.isLoading = true;
    this.appMediaService.getAppMediaByIdGet(Number(this.id)).subscribe(
        (res) => {
          this.appMediaDto = res;
          this.selectedCategoryName = res.mediaCategoryId || "";
          const moduleId = res.mediaModulId || "";
          
          // Load modules based on selected category first, then set selectedModuleId
          if (this.selectedCategoryName) {
            // Load modules and set selectedModuleId after modules are loaded
            this.loadModules(this.selectedCategoryName, moduleId);
          } else {
            this.selectedModuleId = moduleId;
          }
          
          // Also set selectedModuleId immediately as fallback
          if (moduleId) {
            this.selectedModuleId = moduleId;
          }

          // Get data from first mediaDetails if available
          if (res.mediaDetails && res.mediaDetails.length > 0) {
            const firstDetail = res.mediaDetails[0];
            this.orderBy = firstDetail.seqNo || 0;
            this.selectedLanguage = firstDetail.language || "";
            this.selectedDeviceTypeId = firstDetail.deviceDensityId || null;
            
            // Set existing file if available
            if (firstDetail.fileUrl) {
              this.existingFilesDesktop = {
                entryId: firstDetail.id || null,
                publicLink: firstDetail.fileUrl,
                filename: firstDetail.fileName || null,
                mimeType: firstDetail.fileFormat || null,
              };
            }
          }

          // Set timer value if available
          this.timerValue = res.atimer || 3;

          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.log(error);
          this.alertService.errorMessage(
              "update",
              this.tl.instant("common.errorUUIDNotValid"),
              "Error",
          );

          this.router.navigateByUrl("/admin/banner-management/list");
        },
    );
  }

  prepareAppMedia(): UpsertAppMediaCommand {
    // Ensure we have the category and module IDs
    const categoryId = this.selectedCategoryName || this.appMediaDto?.mediaCategoryId;
    const moduleId = this.selectedModuleId || this.appMediaDto?.mediaModulId;
    
    // Format dates to yyyy-MM-dd format
    let startDateStr: string | null = null;
    let endDateStr: string | null = null;
    
    if (this.appMediaDto?.startDate) {
      const startDate = new Date(this.appMediaDto.startDate);
      startDateStr = startDate.toISOString().split('T')[0];
    }
    
    if (this.appMediaDto?.endDate) {
      const endDate = new Date(this.appMediaDto.endDate);
      endDateStr = endDate.toISOString().split('T')[0];
    }
    
    const appMedia: AppMedia = {
      id: this.id ? Number(this.id) : undefined,
      seqNo: this.appMediaDto?.seqNo || null,
      startDate: startDateStr,
      endDate: endDateStr,
      status: this.appMediaDto?.status || 'ACTIVE',
    };
    
    // Add mediaCategory and mediaModul as objects with id (not mediaCategoryId/mediaModulId)
    if (categoryId) {
      appMedia.mediaCategory = { id: categoryId } as AppMediaCategory;
    }
    if (moduleId) {
      appMedia.mediaModul = { id: moduleId } as AppMediaModul;
    }
    
    // Explicitly remove mediaCategoryId and mediaModulId to avoid confusion
    // We only use mediaCategory and mediaModul objects
    
    // Add timer fields if category is MC001
    if (this.selectedCategoryName === 'MC001') {
      appMedia.isTimer = 'Y';
      appMedia.atimer = this.timerValue || 3;
    } else {
      appMedia.isTimer = 'N';
      appMedia.atimer = 0;
    }
    
    // Remove undefined values to ensure proper JSON serialization
    Object.keys(appMedia).forEach(key => {
      if (appMedia[key] === undefined) {
        delete appMedia[key];
      }
    });
    
    return { appMedia };
  }

  prepareAppMediaDetails(mediaId: number): AppMediaDetails {
    const appMediaDetails: AppMediaDetails = {
      mediaId: mediaId,
      language: this.selectedLanguage,
      deviceDensityId: this.selectedDeviceTypeId,
      seqNo: this.orderBy,
      fileUrl: this.existingFilesDesktop?.publicLink || null,
      fileName: this.existingFilesDesktop?.filename || null,
      fileFormat: this.existingFilesDesktop?.mimeType || null,
    };
    
    return appMediaDetails;
  }


  onSubmit(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    // Ensure selectedCategoryName and selectedModuleId are set from form
    const categoryValue = form.form.get('category')?.value;
    const moduleValue = form.form.get('module')?.value;
    
    if (categoryValue) {
      this.selectedCategoryName = categoryValue;
    }
    if (moduleValue) {
      this.selectedModuleId = moduleValue;
    }

    // Validate required fields
    if (!this.selectedCategoryName || !this.selectedModuleId) {
      this.alertService.errorMessage(
        this.isEditMode ? "update" : "create",
        "Kategori dan Modul adalah wajib"
      );
      this.isSubmitting = false;
      return;
    }
    
    // Also update appMediaDto with the selected values
    if (this.appMediaDto) {
      this.appMediaDto.mediaCategoryId = this.selectedCategoryName;
      this.appMediaDto.mediaModulId = this.selectedModuleId;
    }

    this.alertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const mediaId = this.appMediaDto?.id || (this.id ? Number(this.id) : null);

        if (mediaId) {
          // Edit mode: Get existing AppMedia and update it with same structure
          this.appMediaService.getAppMediaByIdGet(mediaId).subscribe(
            (existingAppMedia) => {
              // Prepare AppMedia with updated fields but keep existing mediaDetails structure
              const appMediaCommand = this.prepareAppMedia();
              appMediaCommand.appMedia.id = mediaId;
              
              // Keep existing mediaDetails from the response (same as getAppMediaById)
              appMediaCommand.appMedia.mediaDetails = existingAppMedia.mediaDetails || [];
              
              console.log("AppMedia Command (single call):", JSON.stringify(appMediaCommand, null, 2));

              // Single call to upsertAppMedia with complete payload (same structure as getAppMediaById response)
              this.appMediaService.upsertAppMediaPost(appMediaCommand, 'body', false, {
                httpHeaderAccept: 'application/json'
              }).subscribe(
                (res) => {
                  this.isSubmitting = false;
                  this.alertService.successMessage(
                    this.isEditMode ? "update" : "create",
                  );
                  this.router.navigateByUrl("/admin/banner-management/list");
                },
                (error) => {
                  this.isSubmitting = false;
                  console.error("Error saving AppMedia:", error);
                  this.alertService.errorMessage(
                    this.isEditMode ? "update" : "create",
                    error?.error?.message || error?.message,
                  );
                }
              );
            },
            (error) => {
              this.isSubmitting = false;
              console.error("Error loading existing AppMedia:", error);
              this.alertService.errorMessage(
                this.isEditMode ? "update" : "create",
                "Gagal memuatkan data sedia ada",
              );
            }
          );
        } else {
          // Create mode: Prepare new AppMedia without mediaDetails
          const appMediaCommand = this.prepareAppMedia();
          appMediaCommand.appMedia.mediaDetails = [];
          
          console.log("AppMedia Command (new):", JSON.stringify(appMediaCommand, null, 2));

          // Single call to upsertAppMedia
          this.appMediaService.upsertAppMediaPost(appMediaCommand, 'body', false, {
            httpHeaderAccept: 'application/json'
          }).subscribe(
            (res) => {
              this.isSubmitting = false;
              this.alertService.successMessage("create");
              this.router.navigateByUrl("/admin/banner-management/list");
            },
            (error) => {
              this.isSubmitting = false;
              console.error("Error saving AppMedia:", error);
              this.alertService.errorMessage("create", error?.error?.message || error?.message);
            }
          );
        }
      } else {
        this.isSubmitting = false;
      }
    });
  }

  getUploadResultDesktop(evt) {
    // Handle both response formats:
    // 1. Direct response object with publicLink
    // 2. Nested in lsFileUploadDto
    const uploadData = evt?.lsFileUploadDto || evt;
    const publicLink = uploadData?.publicLink;
    
    if (publicLink) {
      // Update existingFilesDesktop to show the uploaded file
      this.existingFilesDesktop = {
        entryId: uploadData.entryId || uploadData.publicLink,
        publicLink: publicLink,
        filename: uploadData.filename || null,
        mimeType: uploadData.mimeType || null,
        fullPublicLink: uploadData.fullPublicLink || null
      } as LSFileUploadDto;
    }
  }

  getUploadResultThumbnail(evt) {
    // Thumbnail upload handler if needed
  }

  getUploadResultMobile(evt) {
    // Mobile upload handler if needed
  }

  onBack() {
    this.router.navigateByUrl("/admin/banner-management/list");
  }

  protected readonly UserDto = UserDto;

  removeUploader() {}

  onDeleteBannerImage() {
    this.alertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        // Clear the banner image data
        this.existingFilesDesktop = null;
        this.selectedLanguage = "";
        this.selectedDeviceTypeId = null;
        this.orderBy = 0;
      }
    });
  }

  onDeleteBannerDetail(detailId: number) {
    if (!detailId) return;
    
    this.alertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        // Get existing AppMedia with current mediaDetails
        const mediaId = this.appMediaDto?.id || (this.id ? Number(this.id) : null);
        if (!mediaId) {
          this.alertService.errorMessage("delete", "Media ID tidak ditemui");
          return;
        }

        this.isSubmitting = true;

        this.appMediaService.getAppMediaByIdGet(mediaId).subscribe(
          (existingAppMedia) => {
            // Prepare AppMedia with updated mediaDetails (remove the deleted one)
            const appMediaCommand = this.prepareAppMedia();
            appMediaCommand.appMedia.id = mediaId;
            
            // Get existing mediaDetails and remove the one to be deleted
            const existingDetails = (existingAppMedia.mediaDetails || []).filter(
              (detail) => detail.id !== detailId
            );
            
            appMediaCommand.appMedia.mediaDetails = existingDetails;
            
            console.log("Deleting AppMediaDetail:", detailId, "Updated mediaDetails:", existingDetails);

            // Save AppMedia with updated mediaDetails
            this.appMediaService.upsertAppMediaPost(appMediaCommand, 'body', false, {
              httpHeaderAccept: 'application/json'
            }).subscribe(
              (res) => {
                console.log("AppMediaDetail deleted successfully:", res);
                this.isSubmitting = false;
                
                // Reload AppMedia to refresh the list
                this.getAppMedia();
                
                this.alertService.successMessage("delete");
              },
              (error) => {
                console.error("Error deleting AppMediaDetail:", error);
                this.isSubmitting = false;
                this.alertService.errorMessage("delete", "Gagal memadam data");
              }
            );
          },
          (error) => {
            console.error("Error loading existing AppMedia:", error);
            this.isSubmitting = false;
            this.alertService.errorMessage("delete", "Gagal memuatkan data sedia ada");
          }
        );
      }
    });
  }

  openAddBannerModal() {
    // Reset modal form values
    this.modalSelectedLanguage = "";
    this.modalSelectedDeviceTypeId = null;
    this.modalOrderBy = 0;
    this.modalExistingFilesDesktop = null;
    
    this.modalRef = this.modalService.open(this.addBannerModal, {
      size: 'lg',
      backdrop: 'static',
      keyboard: false
    });
  }

  closeAddBannerModal() {
    if (this.modalRef) {
      this.modalRef.close();
      this.modalRef = null;
    }
  }

  incrementModalOrderBy() {
    this.modalOrderBy = (this.modalOrderBy || 0) + 1;
  }

  decrementModalOrderBy() {
    if (this.modalOrderBy > 0) {
      this.modalOrderBy = this.modalOrderBy - 1;
    }
  }

  getModalUploadResultDesktop(evt) {
    // Handle different response formats:
    // 1. From FileUpload2Component event: { fileUploadDto: FileUploadDto, data: any }
    // 2. Direct response object with publicLink
    // 3. Nested in lsFileUploadDto (legacy)
    let uploadData = evt?.fileUploadDto || evt?.lsFileUploadDto || evt;
    
    if (uploadData && uploadData.publicLink) {
      // Ensure we have a proper LSFileUploadDto structure
      this.modalExistingFilesDesktop = {
        entryId: uploadData.entryId || uploadData.publicLink,
        publicLink: uploadData.publicLink,
        filename: uploadData.filename || null,
        mimeType: uploadData.mimeType || null,
        fullPublicLink: uploadData.fullPublicLink || null
      } as LSFileUploadDto;
    } else if (uploadData) {
      // Fallback: use as-is if it has the structure
      this.modalExistingFilesDesktop = uploadData as LSFileUploadDto;
    }
  }

  removeModalUploader() {
    this.modalExistingFilesDesktop = null;
  }

  onSubmitAddBanner(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      return;
    }

    // Validate required fields
    if (!this.modalSelectedLanguage || !this.modalSelectedDeviceTypeId || this.modalOrderBy === null || this.modalOrderBy === undefined) {
      this.alertService.errorMessage("create", "Sila isi semua medan yang wajib");
      return;
    }

    // Validate file upload
    if (!this.modalExistingFilesDesktop || !this.modalExistingFilesDesktop.publicLink) {
      this.alertService.errorMessage("create", "Sila muat naik fail");
      return;
    }

    // Ensure we have AppMedia ID (either from existing or need to create)
    const mediaId = this.appMediaDto?.id || (this.id ? Number(this.id) : null);
    if (!mediaId) {
      this.alertService.errorMessage("create", "Sila simpan maklumat banner terlebih dahulu");
      return;
    }

    this.isSubmitting = true;

    // Prepare AppMediaDetails from modal form
    const appMediaDetails: AppMediaDetails = {
      mediaId: mediaId,
      language: this.modalSelectedLanguage,
      deviceDensityId: this.modalSelectedDeviceTypeId,
      seqNo: this.modalOrderBy,
      fileUrl: this.modalExistingFilesDesktop.publicLink,
      fileName: this.modalExistingFilesDesktop.filename || null,
      fileFormat: this.modalExistingFilesDesktop.mimeType || null
    };

    // Get existing AppMedia with current mediaDetails
    this.appMediaService.getAppMediaByIdGet(mediaId).subscribe(
      (existingAppMedia) => {
        // Prepare AppMedia with updated mediaDetails
        const appMediaCommand = this.prepareAppMedia();
        appMediaCommand.appMedia.id = mediaId;
        
        // Get existing mediaDetails or initialize empty array
        const existingDetails = existingAppMedia.mediaDetails || [];
        
        // Check if detail with same language and deviceDensityId already exists
        const existingDetailIndex = existingDetails.findIndex(
          (detail) => detail.language === this.modalSelectedLanguage && 
                     detail.deviceDensityId === this.modalSelectedDeviceTypeId
        );
        
        if (existingDetailIndex >= 0) {
          // Update existing detail
          existingDetails[existingDetailIndex] = {
            ...existingDetails[existingDetailIndex],
            ...appMediaDetails
          };
        } else {
          // Add new detail
          existingDetails.push(appMediaDetails);
        }
        
        appMediaCommand.appMedia.mediaDetails = existingDetails;
        
        console.log("Saving AppMedia with Details:", JSON.stringify(appMediaCommand, null, 2));

        // Save AppMedia with updated mediaDetails
        this.appMediaService.upsertAppMediaPost(appMediaCommand, 'body', false, {
          httpHeaderAccept: 'application/json'
        }).subscribe(
          (res) => {
            console.log("AppMedia saved successfully:", res);
            this.isSubmitting = false;
            this.closeAddBannerModal();
            
            // Reload AppMedia to refresh the list
            this.getAppMedia();
            
            this.alertService.successMessage("create");
          },
          (error) => {
            console.error("Error saving AppMedia:", error);
            this.isSubmitting = false;
            this.alertService.errorMessage("create", "Gagal menyimpan data");
          }
        );
      },
      (error) => {
        console.error("Error loading existing AppMedia:", error);
        this.isSubmitting = false;
        this.alertService.errorMessage("create", "Gagal memuatkan data sedia ada");
      }
    );
  }
}
