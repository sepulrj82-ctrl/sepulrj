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
  SmsTemplateConfig,
  SmsTemplateConfigControllerService,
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
  selector: "app-sms-template-config-create",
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
  templateUrl: "./sms-template-config-create.component.html",
  styleUrl: "./sms-template-config-create.component.scss",
})
export class SmsTemplateConfigCreateComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  @ViewChild(TestSmsComponent) testSmsModal: TestSmsComponent;

  id: number;
  smsTemplateConfig: SmsTemplateConfig;
  isEditMode = false;

  editorConfig: AngularEditorConfig = {
    editable: true, // Whether the editor is editable
    spellcheck: true, // Enable browser spellcheck
    height: "200px", // Fixed height
    minHeight: "100px", // Minimum height
    maxHeight: "200px", // Maximum height
    width: "auto", // Width of the editor
    minWidth: "0", // Minimum width
    translate: "yes", // i18n support
    enableToolbar: true, // Show the toolbar
    showToolbar: true, // Display toolbar on focus
    placeholder: "Enter text here...", // Placeholder text
    defaultParagraphSeparator: "", // Could be 'p', 'div', etc.
    defaultFontName: "", // Default font
    defaultFontSize: "", // Default font size (e.g., '5')
    fonts: [
      // Font list
      { class: "arial", name: "Arial" },
      { class: "times-new-roman", name: "Times New Roman" },
      { class: "calibri", name: "Calibri" },
      { class: "comic-sans-ms", name: "Comic Sans MS" },
    ],
    uploadUrl: "", // Image upload URL (if enabled)
    uploadWithCredentials: false, // With credentials (CORS)
    sanitize: true, // Enable HTML sanitization
    toolbarPosition: "top", // 'top' or 'bottom'
    toolbarHiddenButtons: [
      // Hide buttons (2D array)
      [],
      ["insertImage", "insertVideo"],
    ],
    outline: false, // If true, removes editor border
    customClasses: [
      {
        name: "btn-primary",
        class: "btn btn-primary",
      },
      {
        name: "highlight-yellow",
        class: "highlight-yellow",
        tag: "span",
      },
      {
        name: "big-heading",
        class: "big-heading",
        tag: "h2",
      },
    ],
  };

  constructor(
    private smsTemplateConfigControllerService: SmsTemplateConfigControllerService,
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
    this.smsTemplateConfig = {} as SmsTemplateConfig;
  }

  getSmsTemplateConfig() {
    this.isLoading = true;
    this.smsTemplateConfigControllerService
      .getSmsTemplateConfigGet(this.id)
      .subscribe(
        (res) => {
          this.smsTemplateConfig = res;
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
      ...this.smsTemplateConfig,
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

        this.smsTemplateConfigControllerService
          .upsertSmsTemplateConfigPost(_command)
          .subscribe(
            (res) => {
              this.smsTemplateConfig = res;
              this.isSubmitting = false;
              this.sweetAlertService.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl(
                "/admin/setting/smsConfig/create?id=" +
                  this.smsTemplateConfig.id,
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
    this.router.navigateByUrl("/admin/setting/smsConfig");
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
