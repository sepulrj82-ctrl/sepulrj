import { Component, OnInit, TemplateRef, ViewChild } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { ActivatedRoute, Router } from "@angular/router";
import { DragDropModule } from "@angular/cdk/drag-drop";
import {
  Broadcast,
  BroadcastControllerService,
  BroadcastDto,
  FileUploadDto,
  UpsertBroadcastCommand,
  UserDto,
} from "../../../../../../@services/gen";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";
import { FileUpload2Component } from "@views/pages/@shared/file-upload2/file-upload2.component";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { BroadcastContributorModalComponent } from "@views/pages/@shared/broadcast-contributor-modal/broadcast-contributor-modal.component";

@Component({
  selector: "app-broadcast-edit",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    NgIf,
    TranslatePipe,
    FormsModule,
    NgClass,
    DragDropModule,
    CardComponent,
    CardContentComponent,
    CardHeaderComponent,
    CardFooterComponent,
    AngularEditorModule,
    BtnProcessComponent,
    NgForOf,
    FileUpload2Component,
    DatePipe,
  ],
  templateUrl: "./broadcast-edit.component.html",
  styleUrl: "./broadcast-edit.component.scss",
})
export class BroadcastEditComponent implements OnInit {
  broadcastDto: BroadcastDto = {
    status: Broadcast.StatusEnum.Drafted,
  } as BroadcastDto;
  selectedContributorList: UserDto[] = [];
  id: number;
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  isEditMode = false;
  isPopup: boolean = true;
  minPublishDate: string;
  minPublishTime: string;
  formRef!: NgForm;

  @ViewChild("previewModal") previewModal!: TemplateRef<any>;

  editorConfig: AngularEditorConfig = {
    editable: true,
    spellcheck: true,
    height: "250px",
    minHeight: "150px",
    maxHeight: "auto",
    width: "auto",
    translate: "yes",
    enableToolbar: true,
    showToolbar: true,
    placeholder: "Enter content here...",
    defaultParagraphSeparator: "p",
    sanitize: false,
    toolbarPosition: "top",
    fonts: [
      { class: "arial", name: "Arial" },
      { class: "calibri", name: "Calibri" },
      { class: "calibri-light", name: "Calibri Light" },
      { class: "aptos", name: "Aptos" },
      { class: "aptos-display", name: "Aptos Display" },
      { class: "aptos-light", name: "Aptos Light" },
      { class: "aptos-serif", name: "Aptos Serif" },
    ],
    toolbarHiddenButtons: [
      [
        "undo",
        "redo",
        "strikeThrough",
        "subscript",
        "superscript",
        "indent",
        "outdent",
        "heading",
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

  existingFilesBannerImage: FileUploadDto;
  existingFilesPopupImage: FileUploadDto;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private alertService: SweetAlertService,
    private bs: BroadcastControllerService,
    private tl: TranslateService,
    private ms: NgbModal,
  ) {}

  ngOnInit(): void {
    this.setMinDateTime();
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getBroadcast();
      } else {
        this.initBroadcast();
      }
    });
  }

  setMinDateTime() {
    const now = new Date();
    this.minPublishDate = now.toISOString().split("T")[0];
    const hours = now.getHours().toString().padStart(2, "0");
    const minutes = now.getMinutes().toString().padStart(2, "0");
    this.minPublishTime = `${hours}:${minutes}`;
  }

  initBroadcast() {
    this.broadcastDto = {
      status: Broadcast.StatusEnum.Drafted,
      publishNow: false,
      broadcastType: Broadcast.BroadcastTypeEnum.Popup,
    } as BroadcastDto;
    this.isPopup = true;
  }

  getBroadcast() {
    this.isLoading = true;
    this.bs
      .getBroadcastByIdGet(this.id, "body", false, {
        httpHeaderAccept: "application/json" as any,
      })
      .subscribe({
        next: (res) => {
          console.log(res);
          this.broadcastDto = res;
          this.isPopup =
            this.broadcastDto.broadcastType ===
            Broadcast.BroadcastTypeEnum.Popup;
          this.existingFilesBannerImage = {
            publicLink: this.broadcastDto.bannerImage,
          };
          this.existingFilesPopupImage = {
            publicLink: this.broadcastDto.popupImage,
          };
          this.selectedContributorList = this.broadcastDto.userDtoList || [];
          this.isLoading = false;
        },
        error: () => {
          this.isLoading = false;
          this.alertService.errorMessage(
            "error",
            this.tl.instant("common.errorUUIDNotValid"),
          );
          this.onBack();
        },
      });
  }

  private prepareCommand(status: Broadcast.StatusEnum): UpsertBroadcastCommand {
    const model = JSON.parse(JSON.stringify(this.broadcastDto));
    model.status = status;
    model.userDtoList = this.selectedContributorList;

    const formatDateTime = (date: string, time: string) => {
      if (!date || !time) return null;
      const dateOnly = date.includes("T") ? date.split("T")[0] : date;
      return new Date(`${dateOnly}T${time}`).toISOString();
    };

    if (!model.publishNow) {
      model.publishDate = formatDateTime(model.publishDate, model.publishTime);
    } else {
      model.publishDate = new Date().toISOString();
    }

    model.expiredDate = formatDateTime(model.expiredDate, model.expiredTime);

    return { broadcast: model };
  }

  onSaveDraft(form: NgForm) {
    if (this.isSubmitting || !form.valid) {
      form.form.markAllAsTouched();
      return;
    }
    this.alertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.bs
          .upsertBroadcastPost(
            this.prepareCommand(Broadcast.StatusEnum.Drafted),
          )
          .subscribe({
            next: () => {
              this.alertService.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.onBack();
            },
            error: (err) => {
              this.isSubmitting = false;
              this.alertService.errorMessage(
                "error",
                err?.error?.message || "Failed to save",
              );
            },
          });
      }
    });
  }

  onPublishingBroadcast() {
    this.isSubmitting = true;
    this.bs
      .upsertBroadcastPost(this.prepareCommand(Broadcast.StatusEnum.Scheduled))
      .subscribe({
        next: () => {
          this.alertService.successMessage(
            this.isEditMode ? "update" : "create",
          );
          this.onBack();
        },
        error: (err) => {
          this.isSubmitting = false;
          this.alertService.errorMessage(
            "error",
            err?.error?.message || "Failed to publish",
          );
        },
      });
  }

  onBack() {
    this.router.navigateByUrl("/admin/broadcast");
  }

  isDisabled() {
    return (
      this.id > 0 && this.broadcastDto.status !== Broadcast.StatusEnum.Drafted
    );
  }

  onBroadcastTypeChange() {
    this.broadcastDto.broadcastType = this.isPopup
      ? Broadcast.BroadcastTypeEnum.Popup
      : Broadcast.BroadcastTypeEnum.Push;
  }

  onPublishNowChange() {
    if (this.broadcastDto.publishNow) {
      const now = new Date();
      this.broadcastDto.publishDate = now.toISOString().split("T")[0];
      this.broadcastDto.publishTime = now.toTimeString().slice(0, 5) as any;
    }
  }

  openAddContributorModal(): void {
    const modalRef = this.ms.open(BroadcastContributorModalComponent, {
      size: "lg",
      backdrop: "static",
    });
    modalRef.componentInstance.onSubmit.subscribe((data: any) => {
      this.selectedContributorList = data.selectedContributors;
      this.broadcastDto.gender = data.gender;
      this.broadcastDto.religion = data.religion;
      this.broadcastDto.militaryService = data.militaryService;
      this.broadcastDto.specificUsers = data.isSpecificUsers;
    });
  }

  openPreviewModal(form: NgForm) {
    this.formRef = form;
    if (!form.valid) {
      form.form.markAllAsTouched();
      return;
    }
    this.ms.open(this.previewModal, {
      size: "xl",
      scrollable: true,
      backdrop: "static",
    });
  }

  confirmPublish(modal: any) {
    modal.close();
    this.onPublishingBroadcast();
  }

  getUploadResultBannerImage(evt: any) {
    this.broadcastDto.bannerImage = evt?.fileUploadDto?.publicLink;
  }
  getUploadResultPopupImage(evt: any) {
    this.broadcastDto.popupImage = evt?.fileUploadDto?.publicLink;
  }

  getBroadcastStatus(status: Broadcast.StatusEnum) {
    const map = {
      [Broadcast.StatusEnum.Drafted]: "info",
      [Broadcast.StatusEnum.Scheduled]: "warning",
      [Broadcast.StatusEnum.Published]: "success",
      [Broadcast.StatusEnum.Expired]: "danger",
    };
    return map[status] || "secondary";
  }

  protected readonly Broadcast = Broadcast;
  protected readonly BroadcastDto = BroadcastDto;
}
