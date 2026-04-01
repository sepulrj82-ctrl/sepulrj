import { Component, OnInit} from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import {
  ContactUs,
  ContactUsControllerService,
  ContactUsDto,
  UpsertContactUsCommand,
  UserDto,
} from "@services/gen";
import { FormsModule, NgForm} from "@angular/forms";
import { AuthService } from "@services/auth-service";
import { SweetAlertService } from "@services/sweet-alert.service";
import { QuillEditorComponent } from "ngx-quill";
import {
  NgLabelTemplateDirective,
  NgOptionTemplateDirective,
  NgSelectComponent,
} from "@ng-select/ng-select";
import { DomSanitizer } from "@angular/platform-browser";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { FroalaEditorModule } from "angular-froala-wysiwyg";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import Swal from "sweetalert2";
import {NgbModule} from "@ng-bootstrap/ng-bootstrap";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {CardFooterComponent} from "@views/pages/@shared/card/card-footer/card-footer.component";
import {CardHeaderComponent} from "@views/pages/@shared/card/card-header/card-header.component";
import {NgClass, NgFor, NgIf} from "@angular/common";
import {EmailComponent} from "@views/pages/apps/email/email.component";
import {ComposeComponent} from "@views/pages/apps/email/compose/compose.component";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {BtnProcessComponent} from "@views/pages/@shared/btn-process/btn-process.component";

@Component({
  selector: "app-email-setting",
  standalone: true,
  imports: [
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    CardFooterComponent,
    CardHeaderComponent,
    FormsModule,
    NgClass,
    NgIf,
    NgFor,
    QuillEditorComponent,
    EmailComponent,
    ComposeComponent,
    NgLabelTemplateDirective,
    NgOptionTemplateDirective,
    NgSelectComponent,
    TranslatePipe,
    FroalaEditorModule,
    AngularEditorModule,
    SpinnerComponent,
    BtnProcessComponent,
    NgbModule,
  ],
  templateUrl: "./email-setting.component.html",
  styleUrl: "./email-setting.component.scss",
})
export class EmailSettingComponent implements OnInit {
  id: number = null;
  isEditMode: boolean = false;
  contactUs: ContactUsDto;
  isSubmitting: boolean = false;
  isLoading: boolean = false;
  userDto: UserDto;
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
      ],
    ],
  };

  constructor(
    private router: Router,
    private as: AuthService,
    private route: ActivatedRoute,
    private sa: SweetAlertService,
    private sanitizer: DomSanitizer,
    private tl: TranslateService,
    private cus: ContactUsControllerService,
  ) {}

  ngOnInit(): void {
    this.userDto = this.as.getUser();
    this.getContactInfo();
    if (!this.id) {
      this.isEditMode = false;
      this.initForm();
    }
  }

  initForm() {
    this.contactUs = {
      email: "",
      emailLink: "",
      facebook: "",
      hotlineNo: "",
      instagram: "",
      linkedIn: "",
      phoneNo: "",
      twitter: "",
      youtube: "",
      whatsapp: "",
      whatsappLink: "",
      contactLocations: []
    } as ContactUsDto;
  }

  generateEmailLink() {
    const cleanMsg = this.transformHtml(this.contactUs.emailMessage);
    const body = encodeURIComponent(cleanMsg);
    this.contactUs.emailLink = `mailto:${this.contactUs.email}?&body=${body}`;

    if (this.contactUs.emailLink) {
      Swal.fire("Success!", "Link generated successfully", "success");
    }
  }

  previewEmail() {
    window.location.href = this.contactUs.emailLink; // Opens the email client with pre-filled subject and body
  }

  transformHtml(content: string): string {
    return content
      .replace(/<div>/g, "\n") // Remove <p> tags
      .replace(/<\/div>/g, " ") // Replace </p> with newline
      .replace(/&nbsp;/g, "") // Replace &nbsp; with space
      .replace(/<br>/g, "") // Replace <br> with newline
      .replace(/<span style>/g, "\n") // Remove <span> tags
      .replace(/<\/span>/g, " "); // Replace </span> with newline
  }

  getContactInfo() {
    this.isLoading = true;
    this.cus.getContactUsGet().subscribe(
      (res) => {
        this.contactUs = res;
        this.id = this.contactUs.id;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  prepare(): UpsertContactUsCommand {
    let _model: ContactUs = {
      ...this.contactUs,
    } as ContactUs;
    return { contactus: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) {
      return;
    }

    this.sa.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.cus.upsertContactUsPost(_command).subscribe(
          (res) => {
            this.contactUs = res;
            this.isSubmitting = false;
            this.sa.successMessage(this.isEditMode ? "update" : "create");
          },
          (error) => {
            this.isSubmitting = false;
            this.sa.errorMessage(
              this.isEditMode ? "update" : "create",
              error?.error?.message,
            );
          },
        );
      } else {
        this.isSubmitting = false;
      }
    });
  }

}
