import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { CommonModule, DatePipe, NgIf } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  AppConfigControllerService,
  MessageTemplateConfig,
  MessageTemplateConfigControllerService,
  ProfileCompletionTaskDto,
  ProfileCompletionVerifyTaskCommand,
  UserControllerService,
} from "@services/gen";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { SweetAlertService } from "@services/sweet-alert.service";
import { SpinnerComponent } from "../spinner/spinner.component";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { firstValueFrom } from "rxjs";
import { AuthService } from "@services/auth-service";
import { LangService } from "@services/lang.service";

@Component({
  selector: "app-user-consent-modal",
  standalone: true,
  imports: [
    NgIf,
    FormsModule,
    TranslatePipe,
    CommonModule,
    DatePipe,
    SpinnerComponent,
  ],
  templateUrl: "./user-consent-modal.component.html",
  styleUrl: "./user-consent-modal.component.scss",
})
export class UserConsentModalComponent implements OnInit {
  @Output() onClose = new EventEmitter<void>();
  @Input() userUuid!: string;

  isLoading: boolean = false;
  isSubmitting: boolean = false;
  wordingHtml: SafeHtml = "";

  constructor(
    private userControllerService: UserControllerService,
    private auth: AuthService,
    private sweetAlertService: SweetAlertService,
    private translateService: TranslateService,
    private langService: LangService,
    private messageTemplateConfigControllerService: MessageTemplateConfigControllerService,
    private sanitizer: DomSanitizer,
  ) {
    this.initText();
  }

  ngOnInit() {}

  initText() {
    this.isLoading = true;
    this.messageTemplateConfigControllerService
      .getMessageTemplateConfigByCodeGet(
        "firsttime.consent.disclaimer",
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        if (this.langService.currentLocale === "Malay") {
          this.wordingHtml = this.sanitizer.bypassSecurityTrustHtml(
            (res?.msgBodyMs || "").replace(/\n/g, "<br/>"),
          );
        } else {
          this.wordingHtml = this.sanitizer.bypassSecurityTrustHtml(
            (res?.msgBodyEn || "").replace(/\n/g, "<br/>"),
          );
        }

        this.isLoading = false;
      });
  }

  onProceed() {
    if (this.isSubmitting) return;
    this.isSubmitting = true;
    try {
      let command = {
        userUuid: this.userUuid,
      };
      this.userControllerService
        .upsertUserConsentLogPost(command)
        .subscribe((res) => {
          this.sweetAlertService.successMessage(
            "update",
            this.translateService.instant("userConsent.verificationSuccess"),
          );

          this.close();
        });
    } finally {
      this.isSubmitting = false;
    }
  }

  onNo() {
    this.auth.logout(); // clear token/session

    this.close();
  }

  close(): void {
    this.onClose.emit();
  }
}
