import { Component, OnInit, ViewChild } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  TitleCasePipe,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import {
  EmailTemplateConfig,
  EmailTemplateConfigControllerService,
  UpsertEmailTemplateConfigCommand,
} from "../../../../../../../@services/gen";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { ActivatedRoute, Router } from "@angular/router";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { AuthService } from "../../../../../../../@services/auth-service";
import { FormatAddressPipe } from "../../../../../../../core/pipe/format-address.pipe";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../../@shared/card/card-header/card-header.component";
import {
  AngularEditorConfig,
  AngularEditorModule,
} from "@kolkov/angular-editor";
import { OtpComponent } from "../../../../../@shared/otp/otp.component";
import { TestEmailComponent } from "@views/pages/@shared/test-email/test-email.component";
import {BtnProcessComponent} from "../../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-email-template-config-create",
  standalone: true,
    imports: [
        ReactiveFormsModule,
        NgSwitch,
        NgIf,
        NgSwitchCase,
        NgForOf,
        TranslatePipe,
        FormsModule,
        SpinnerComponent,
        TitleCasePipe,
        KeyValuePipe,
        NgClass,
        DatePipe,
        FormatAddressPipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        CardFooterComponent,
        CardHeaderComponent,
        AngularEditorModule,
        OtpComponent,
        TestEmailComponent,
        BtnProcessComponent,
    ],
  templateUrl: "./email-template-config-create.component.html",
  styleUrl: "./email-template-config-create.component.scss",
})
export class EmailTemplateConfigCreateComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  @ViewChild(TestEmailComponent) testEmailModal: TestEmailComponent;

  id: number;
  emailTemplateConfig: EmailTemplateConfig;
  isEditMode = false;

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
    private emailTemplateConfigControllerService: EmailTemplateConfigControllerService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private authService: AuthService,
    private router: Router,
    protected httpClient: HttpClient,
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getEmailTemplateConfig();
      } else {
        this.initEmailTemplateConfig();
      }
    });
  }

  initEmailTemplateConfig() {
    this.emailTemplateConfig = {} as EmailTemplateConfig;
  }

  getEmailTemplateConfig() {
    this.isLoading = true;
    this.emailTemplateConfigControllerService
      .getEmailTemplateConfigGet(this.id)
      .subscribe(
        (res) => {
          this.emailTemplateConfig = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.log(error);
        },
      );
  }

  prepare(): UpsertEmailTemplateConfigCommand {
    let _model: EmailTemplateConfig = {
      ...this.emailTemplateConfig,
    } as EmailTemplateConfig;

    return { emailTemplateConfig: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) {
      return;
    }

    console.log(form.form);
    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.emailTemplateConfigControllerService
          .upsertEmailTemplateConfigPost(_command)
          .subscribe(
            (res) => {
              this.emailTemplateConfig = res;
              this.isSubmitting = false;
              this.sweetAlertService.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl(
                "/admin/setting/emailConfig/create?id=" +
                  this.emailTemplateConfig.id,
              );
            },
            (error) => {
              this.isSubmitting = false;
              this.sweetAlertService.errorMessage(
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

  onBack() {
    this.router.navigateByUrl("/admin/setting/emailConfig");
  }

  openTestEmailModal() {
    this.testEmailModal.open();
  }

  // Proceed with OTP verification
  handleTestEmail(otpResult: boolean) {
    console.log("OTP received:", otpResult);
    this.isSubmitting = false;
  }

  handleTestEmailCancel() {
    console.log("OTP modal cancelled.");
    this.isSubmitting = false;
  }
}
