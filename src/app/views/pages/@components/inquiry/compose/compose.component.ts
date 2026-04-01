import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import { ContentChange, QuillModule, SelectionChange } from "ngx-quill";
import { PeoplesData } from "../../../../../core/dummy-datas/peoples.data";
import {
  AppConfigControllerService,
  FileUploadDto,
  GetPagedPointOfInterestQuery,
  Inquiry,
  InquiryControllerService,
  InquiryDto,
  InquiryMessage,
  MessageTemplateConfigControllerService,
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertInquiryCommand,
  User,
  UserControllerService,
  UserDto,
} from "@services/gen";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { NgClass, NgForOf, NgIf, TitleCasePipe } from "@angular/common";
import { SweetAlertService } from "@services/sweet-alert.service";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "@services/auth-service";
import { FroalaEditorModule, FroalaViewModule } from "angular-froala-wysiwyg";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { environment } from "@env/environment";
import { HttpClient } from "@angular/common/http";
import { LangService } from "@services/lang.service";
import { BtnSpinnerComponent } from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import { SpinnerComponent } from "@views/pages/@shared/spinner/spinner.component";
import { FileUpload2Component } from "@views/pages/@shared/file-upload2/file-upload2.component";
import TypeEnum = InquiryDto.TypeEnum;

@Component({
  selector: "app-compose",
  standalone: true,
  imports: [
    FormsModule,
    QuillModule,
    BtnSpinnerComponent,
    TranslatePipe,
    NgIf,
    NgClass,
    NgForOf,
    TitleCasePipe,
    SpinnerComponent,
    FroalaEditorModule,
    FroalaViewModule,
    AngularEditorModule,
    FileUpload2Component,
  ],
  templateUrl: "./compose.component.html",
  styleUrl: "./compose.component.scss",
})
export class ComposeComponent implements OnInit {
  peoples: any[] = [];
  selectedTo: any[] = [];
  selectedCc: any[] = [];

  messageValue = "";
  content: string = "<p>Type something here...</p>";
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
      ],
    ],
  };

  uuid: any;
  inquiryDto: InquiryDto;
  currentUserDto: any;
  userDto: any;
  isSubmitting: boolean = false;
  isLoading: boolean = false;
  types: { key: string; value: string }[] = [];
  rating = 0;
  stars = [];
  defaultStars = 0;
  comment = "";
  poiList: PointOfInterestDto[] = [];
  pointOfInterestId;
  type: InquiryDto.TypeEnum;
  allowedFileTypes = ["pdf", "doc", "docx", "png", "jpg", "jpeg"];
  uploadedFile: File = null;
  fileTooLarge = false;
  existingFile: FileUploadDto;
  existingFiles: any;
  existingFileName: String;
  tempStatus: InquiryDto.StatusEnum;

  constructor(
    private inquiryControllerService: InquiryControllerService,
    private sweetAlertService: SweetAlertService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private appConfigControllerService: AppConfigControllerService,
    private pointOfInterestControllerService: PointOfInterestControllerService,
    private httpClient: HttpClient,
    private messageTemplateConfigControllerService: MessageTemplateConfigControllerService,
    private userControllerService: UserControllerService,
    protected langService: LangService,
    private tl: TranslateService,
    private alertService: SweetAlertService,
  ) {
    this.types = Object.entries(TypeEnum)
      .map(([key, value]) => ({ key, value }))
      .reverse();

    const allowedTypes = [
      TypeEnum.Inquiry,
      TypeEnum.Feedback,
      TypeEnum.Complaint,
    ] as const;

    this.getStarSetting();
    this.getPOI();
  }

  ngOnInit(): void {
    this.peoples = PeoplesData.peoples;
    this.selectedTo = [this.peoples[2].id];
    this.selectedCc = [
      this.peoples[3].id,
      this.peoples[4].id,
      this.peoples[5].id,
    ];

    this.currentUserDto = this.authService.getUser();
    this.getProfile();

    this.route.queryParams.subscribe((params) => {
      this.uuid = params["id"] ? params["id"] : null;
      this.type = params["type"] ? params["type"] : null;
      if (this.uuid) {
        this.getInquiry();
      } else {
        this.initInquiry();
      }
    });
  }

  initInquiry() {
    this.inquiryDto = {} as InquiryDto;
    this.inquiryDto.type = this.type;
  }

  getInquiry() {
    this.isLoading = true;
    this.inquiryControllerService
      .getInquiryByUuidGet(this.uuid, this.currentUserDto.uuid)
      .subscribe(
        (res) => {
          this.inquiryDto = res;
          this.tempStatus = this.inquiryDto.status;
          this.pointOfInterestId = this.inquiryDto.pointOfInterest.id;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        },
      );
  }

  getProfile() {
    this.userControllerService
      .getUserByUuidGet(this.currentUserDto.uuid)
      .subscribe(
        (res) => {
          this.userDto = res;
          this.getPresetMessage();
        },
        (error) => {},
      );
  }

  onSelectionChanged = (event: SelectionChange) => {
    if (event.oldRange == null) {
      this.onFocus();
    }
    if (event.range == null) {
      this.onBlur();
    }
  };

  onContentChanged = (event: ContentChange) => {
    // console.log(event.html);
  };

  onFocus = () => {
    console.log("On Focus");
  };
  onBlur = () => {
    console.log("Blurred");
  };

  protected readonly UserDto = UserDto;

  prepare(): UpsertInquiryCommand {
    let _model: Inquiry = { ...this.inquiryDto } as InquiryDto;

    //Update
    if (this.uuid) {
      _model.id = this.inquiryDto.id;
      delete _model.creationTime;

      let inquiryMessage = {
        message: this.sanitizeContent(this.messageValue),
        user: { id: this.currentUserDto.id },
        fileUrl: this.existingFile,
        fileName: this.existingFileName,
      } as InquiryMessage;

      _model.inquiryMessages.push(inquiryMessage);

      if (
        this.currentUserDto.roles.includes(
          UserDto.RoleEnum.RoleAdmin.toString(),
        ) ||
        this.currentUserDto.roles.includes(UserDto.RoleEnum.RoleMsd.toString())
      ) {
        _model.status = this.tempStatus;
        _model.toUser = this.currentUserDto;
        console.log(this.currentUserDto);
      }
    } else {
      //Inquiry
      this.inquiryDto.pointOfInterest = this.getPoiById(this.pointOfInterestId);

      _model.pointOfInterest = this.inquiryDto.pointOfInterest;

      if (this.langService.currentLocale == "English") {
        _model.subject = this.inquiryDto.pointOfInterest.descriptionEn;
      } else {
        _model.subject = this.inquiryDto.pointOfInterest.descriptionMs;
      }

      _model.status = Inquiry.StatusEnum.New;

      if (
        this.inquiryDto.type == TypeEnum.Inquiry ||
        this.inquiryDto.type == TypeEnum.Complaint
      ) {
        _model.fromUser = { id: this.currentUserDto.id } as User;

        let inquiryMessage = {
          message: this.sanitizeContent(this.messageValue),
          user: { id: this.currentUserDto.id },
          fileUrl: this.existingFile,
          fileName: this.existingFileName,
        } as InquiryMessage;

        if (!_model.inquiryMessages) {
          _model.inquiryMessages = [];
          _model.inquiryMessages.push(inquiryMessage);
        }

        _model.recipientGroup = this.getRecepientGroup();
      } else {
        //Feedback
        _model.fromUser = { id: this.currentUserDto.id } as User;

        let inquiryMessage = {
          message: this.sanitizeContent(this.messageValue),
          user: { id: this.currentUserDto.id },
          fileUrl: this.existingFile,
          fileName: this.existingFileName,
        } as InquiryMessage;

        if (!_model.inquiryMessages) {
          _model.inquiryMessages = [];
          _model.inquiryMessages.push(inquiryMessage);
        }
        _model.recipientGroup = this.getRecepientGroup();
        _model.rate = this.rating;
      }
    }

    return { inquiry: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.sweetAlertService.confirmInquiry().then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.inquiryControllerService.upsertInquiryPost(_command).subscribe(
          (res) => {
            this.inquiryDto = res;

            this.upload();

            this.uuid = res.uuid;
            this.isSubmitting = false;
            this.sweetAlertService.successMessage("create");

            if (
              this.currentUserDto.roles.includes(
                UserDto.RoleEnum.RoleAdmin.toString(),
              )
            ) {
              this.router.navigateByUrl(
                "/admin/inquiry/read?id=" + this.uuid + "&type=" + this.type,
              );
            } else {
              this.router.navigateByUrl(
                "/inquiry/read?id=" + this.uuid + "&type=" + this.type,
              );
            }
          },
          (error) => {
            this.isSubmitting = false;
            this.sweetAlertService.errorMessage("create");
          },
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  onBack() {
    if (this.uuid) {
      if (
        this.currentUserDto.roles.includes(
          UserDto.RoleEnum.RoleAdmin.toString(),
        )
      ) {
        this.router.navigateByUrl(
          "/admin/inquiry/read?id=" + this.uuid + "&type=" + this.type,
        );
      } else {
        this.router.navigateByUrl(
          "/inquiry/read?id=" + this.uuid + "&type=" + this.type,
        );
      }
    } else {
      if (
        this.currentUserDto.roles.includes(
          UserDto.RoleEnum.RoleAdmin.toString(),
        )
      ) {
        this.router.navigateByUrl("/admin/inquiry/inbox?type=" + this.type);
      } else {
        this.router.navigateByUrl("/inquiry/inbox?type=" + this.type);
      }
    }
  }

  getToUser() {
    if (this.inquiryDto?.recipientGroup == InquiryDto.RecipientGroupEnum.Msd) {
      return this.inquiryDto?.fromUser?.userProfile?.fullName;
    } else {
      return this.getRecepientGroup();
    }
  }

  getRecepientGroup() {
    if (
      this.currentUserDto?.roles.includes(
        UserDto.RoleEnum.RoleContributor.toString(),
      )
    ) {
      return Inquiry.RecipientGroupEnum.Msd;
    } else {
      return Inquiry.RecipientGroupEnum.AllContributor;
    }
  }

  sanitizeContent(content: string): string {
    return content
      .replace(/<p>\s*<\/p>/g, "") // Remove empty paragraphs
      .replace(/<p>(\s+)<\/p>/g, "") // Remove <p> with only spaces
      .replace(/<\/p><p>/g, "<br>") // Replace consecutive <p> with <br>
      .replace(/\s{2,}/g, " "); // Reduce multiple spaces to single space
  }

  rate(star: number) {
    this.rating = star;
  }

  protected readonly InquiryDto = InquiryDto;

  getStarSetting() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("feedback.totalStars")
      .subscribe((res) => {
        this.stars = Array(+res.value).fill(0);
        console.log(res.value);
      });

    this.appConfigControllerService
      .getAppConfigByKeyGet("feedback.defaultSelectedStar")
      .subscribe((res) => {
        this.defaultStars = +res.value;
        this.rating = this.defaultStars;
      });
  }

  getPOI() {
    const command = {
      pageRequest: {
        page: 0,
        size: 100,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedPointOfInterestQuery;

    this.pointOfInterestControllerService
      .getPagedPointOfInterestPost(command)
      .subscribe((res) => {
        this.poiList = res.content;
      });
  }

  getPoiById(pointOfInterestId) {
    return this.poiList.find((x) => x.id === +pointOfInterestId);
  }

  // Handle file selection
  onFileSelected(event: any) {
    const file: File = event.target.files[0];

    const maxSizeInBytes = 1 * 1024 * 1024;

    if (file) {
      if (file.size > maxSizeInBytes) {
        this.fileTooLarge = true;
        this.alertService.errorMessage(
          "update",
          this.tl.instant("admin.announcement.fileTooLarge"),
          "Error",
        );
      } else {
        const fileExtension = file.name.split(".").pop()?.toLowerCase();
        if (!this.allowedFileTypes.includes(fileExtension)) {
          alert(
            "Invalid file type! Please upload a PDF, Word (DOC/DOCX), or image (JPG/PNG).",
          );
          return;
        }

        this.uploadedFile = file;
      }
    }
  }

  upload() {
    if (this.uploadedFile) {
      const messages = this.inquiryDto?.inquiryMessages;
      const lastMessageId = messages?.length
        ? messages[messages.length - 1].id
        : null;

      const formData = new FormData();
      formData.append("messageId", lastMessageId.toString()); // Append each file
      formData.append("file", this.uploadedFile); // Append each file

      if (lastMessageId) {
        const api =
          environment.apiUrl +
          "/inquiry/uploadInquiryMessage?id=" +
          lastMessageId;

        this.httpClient.post(api, formData).subscribe({
          next: (res) => {
            console.log("Upload successful", res);

            this.isSubmitting = false;
          },
          error: (err) => console.error("Upload failed", err),
        });
      }
    }
  }

  getPresetMessage() {
    if (
      this.currentUserDto.roles.includes(UserDto.RoleEnum.RoleAdmin.toString())
    ) {
      this.messageTemplateConfigControllerService
        .getMessageTemplateConfigByCodeGet("message.inquiry.preset.fromAdmin")
        .subscribe((res) => {
          this.messageValue = this.replaceMessage(res.msgBodyEn);
        });
    } else {
      this.messageTemplateConfigControllerService
        .getMessageTemplateConfigByCodeGet("message.inquiry.preset.fromUser")
        .subscribe((res) => {
          this.messageValue = this.replaceMessage(res.msgBodyEn);
        });
    }
  }

  replaceMessage(message: string) {
    message = message.replace("[fullName]", this.userDto.userProfile.fullName);
    message = message.replace("[message]", "<br><br><br><br>");
    message = message.replace(
      "[militaryNo]",
      this.userDto.userProfile.militaryNo,
    );
    message = message.replace("[phone]", this.userDto.userProfile.phone);
    message = message.replace("[email]", this.userDto.userProfile.email);
    return message;
  }

  getUploadResult(evt) {
    console.log(evt);
    this.existingFile = evt?.fileUploadDto?.publicLink;
    this.existingFileName = evt?.fileUploadDto?.filename;
  }

  removeUploader(idx?: number) { // Tambah tanda '?' supaya idx jadi optional
    this.existingFile = null;
    this.existingFileName = null;
    this.existingFiles = null;
    this.uploadedFile = null;
  }

  getAllowUpdateStatus() {
    if (this.inquiryDto.id) {
      if (
        this.currentUserDto.roles.includes(
          UserDto.RoleEnum.RoleAdmin.toString(),
        ) ||
        this.currentUserDto.roles.includes(UserDto.RoleEnum.RoleMsd.toString())
      ) {
        return true;
      }
    }

    return false;
  }
}
