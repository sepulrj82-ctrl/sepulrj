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
  MessageTemplateConfig,
  MessageTemplateConfigControllerService,
  SmsTemplateConfig,
  UpsertSmsTemplateConfigCommand,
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
import { TestSmsComponent } from "@views/pages/@shared/test-sms/test-sms.component";
import {BtnProcessComponent} from "../../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-message-template-config-create",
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
        TestSmsComponent,
        BtnProcessComponent,
    ],
  templateUrl: "./message-template-config-create.component.html",
  styleUrl: "./message-template-config-create.component.scss",
})
export class MessageTemplateConfigCreateComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  @ViewChild(TestSmsComponent) testSmsModal: TestSmsComponent;

  id: number;
  messageTemplateConfig: MessageTemplateConfig;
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
    private messageTemplateConfigControllerService: MessageTemplateConfigControllerService,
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
        this.getSmsTemplateConfig();
      } else {
        this.initSmsTemplateConfig();
      }
    });
  }

  initSmsTemplateConfig() {
    this.messageTemplateConfig = {} as SmsTemplateConfig;
  }

  getSmsTemplateConfig() {
    this.isLoading = true;
    this.messageTemplateConfigControllerService
      .getMessageTemplateConfigGet(this.id)
      .subscribe(
        (res) => {
          this.messageTemplateConfig = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.log(error);
        },
      );
  }

  prepare(): UpsertSmsTemplateConfigCommand {
    let _model: SmsTemplateConfig = {
      ...this.messageTemplateConfig,
    } as SmsTemplateConfig;

    return { smsTemplateConfig: _model };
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

        this.messageTemplateConfigControllerService
          .upsertMessageTemplateConfigPost(_command)
          .subscribe(
            (res) => {
              this.messageTemplateConfig = res;
              this.isSubmitting = false;
              this.sweetAlertService.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl(
                "/admin/setting/messageConfig/create?id=" +
                  this.messageTemplateConfig.id,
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
    this.router.navigateByUrl("/admin/setting/messageConfig");
  }

  openTestSmsModal() {
    this.testSmsModal.open();
  }

  // Proceed with OTP verification
  handleTestSms(otpResult: boolean) {
    console.log("OTP received:", otpResult);
    this.isSubmitting = false;
  }

  handleTestSmsCancel() {
    console.log("OTP modal cancelled.");
    this.isSubmitting = false;
  }
}
