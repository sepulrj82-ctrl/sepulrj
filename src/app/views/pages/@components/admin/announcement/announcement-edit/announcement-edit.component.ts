import { Component, ElementRef, OnInit, ViewChild } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgIf } from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ActivatedRoute, Router } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { AnnouncementControllerService } from "../../../../../../@services/gen/api/announcementController.service";
import { AnnouncementDto } from "../../../../../../@services/gen/model/announcementDto";
import { DragDropModule } from "@angular/cdk/drag-drop";
import {
  FileUploadDto,
  UpsertAnnouncementCommand,
  UserDto,
} from "../../../../../../@services/gen";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { NgbTooltip } from "@ng-bootstrap/ng-bootstrap";
import { FileUploadComponent } from "../../../../@shared/file-upload/file-upload.component";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { FileUpload2Component } from "../../../../@shared/file-upload2/file-upload2.component";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-announcement-edit",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgIf,
    TranslatePipe,
    FormsModule,
    NgClass,
    DatePipe,
    DragDropModule,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    CardFooterComponent,
    NgbTooltip,
    AngularEditorModule,
    FileUpload2Component,
    BtnProcessComponent,
  ],
  templateUrl: "./announcement-edit.component.html",
  styleUrl: "./announcement-edit.component.scss",
})
export class AnnouncementEditComponent implements OnInit {
  announcementDto: AnnouncementDto;
  id: string;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isEditMode = false;
  uploadedFile: File = null;
  allowedFileTypes = ["png", "jpg", "jpeg", "webp"];
  fileTooLarge = false;
  existingFilesDesktop: FileUploadDto;
  existingFilesThumbnail: FileUploadDto;
  existingFilesMobile: FileUploadDto;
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
        "insertVideo",
      ],
      [
        "textColor",
        "backgroundColor",
        "customClasses",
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
      private acs: AnnouncementControllerService,
      private tl: TranslateService,
  ) {
    // SIMPLE & CLEAN - FORCE MALAY ONLY
    this.tl.setDefaultLang('ms');
    this.tl.use('ms');
  }

  ngOnInit(): void {
    // WAIT for translation to load before proceeding
    this.tl.get('admin.announcement.detail.title').subscribe({
      next: (res) => {
        console.log('Translation loaded:', res);

        this.route.queryParams.subscribe((params) => {
          this.id = params["id"] ? params["id"] : null;
          if (this.id) {
            this.isEditMode = true;
            this.getAnnouncement();
          } else {
            this.initUser();
          }
        });
      },
      error: (err) => {
        console.error('Translation load error:', err);
      }
    });
  }

  initUser() {
    this.announcementDto = {} as AnnouncementDto;
  }

  getAnnouncement() {
    this.isLoading = true;
    this.acs.getAnnouncementByIdGet(this.id).subscribe(
        (res) => {
          this.announcementDto = res;

          const existingImage: FileUploadDto = {
            entryId: null,
            publicLink: res.imageUrl,
          };

          const existingThumbnail: FileUploadDto = {
            entryId: null,
            publicLink: res.imageThumbnailUrl,
          };

          const existingMobile: FileUploadDto = {
            entryId: null,
            publicLink: res.imageMobileUrl,
          };

          this.existingFilesDesktop = existingImage;
          this.existingFilesThumbnail = existingThumbnail;
          this.existingFilesMobile = existingMobile;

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

          this.router.navigateByUrl("/admin/announcement/list");
        },
    );
  }

  prepare(): UpsertAnnouncementCommand {
    let _model: AnnouncementDto = {
      ...this.announcementDto,
    } as AnnouncementDto;
    console.log("_model", _model);
    return { announcement: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) return;

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.alertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        console.log(_command);

        this.acs.upsertAnnouncementPost(_command).subscribe(
            (res) => {
              this.announcementDto = res;

              this.isSubmitting = false;
              this.alertService.successMessage(
                  this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl("/admin/announcement");
            },
            (error) => {
              this.isSubmitting = false;

            let errorMessage = error?.error?.message || '';

              this.alertService.errorMessage(
                  this.isEditMode ? "update" : "create",
                errorMessage,
              );
            },
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  getUploadResultDesktop(evt) {
    this.announcementDto.imageUrl = evt?.fileUploadDto?.publicLink;
  }

  getUploadResultThumbnail(evt) {
    this.announcementDto.imageThumbnailUrl = evt?.fileUploadDto?.publicLink;
  }

  getUploadResultMobile(evt) {
    this.announcementDto.imageMobileUrl = evt?.fileUploadDto?.publicLink;
  }

  onBack() {
    this.router.navigateByUrl("/admin/announcement");
  }

  protected readonly UserDto = UserDto;

  removeUploader() {}
}
