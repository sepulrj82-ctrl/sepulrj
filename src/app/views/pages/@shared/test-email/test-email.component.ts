import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import { FormGroup, FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgIf } from "@angular/common";
import {
  EmailTemplateConfigControllerService,
  TestEmailCommand,
  UserControllerService,
  UserDto,
  VerifyOtpCommand,
} from "../../../../@services/gen";
import Swal from "sweetalert2";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { LangService } from "../../../../@services/lang.service";
import { BtnSpinnerComponent } from "../btn-spinner/btn-spinner.component";
declare var bootstrap: any;

@Component({
  selector: "app-test-email",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    DatePipe,
    NgClass,
    BtnSpinnerComponent,
    TranslatePipe,
  ],
  templateUrl: "./test-email.component.html",
  styleUrl: "./test-email.component.scss",
})
export class TestEmailComponent implements OnInit {
  @Output() emailSubmitted = new EventEmitter<boolean>();
  @Output() cancelled = new EventEmitter<void>();
  @Input() emailCode: String;

  isVisible: boolean = false;
  isSubmitting: boolean = false;

  fullName = "";
  emailReceiver = "";
  otpCode;

  constructor(
    private emailTemplateConfigControllerService: EmailTemplateConfigControllerService,
    private tl: TranslateService,
    protected langService: LangService,
  ) {}

  ngOnInit(): void {}

  open() {
    this.isVisible = true;
  }

  close() {
    this.isVisible = false;
  }

  submit(form) {
    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }

    console.log("Test");
    let command = {
      emailCode: this.emailCode,
      fullName: this.fullName,
      email: this.emailReceiver,
      otpCode: this.otpCode,
    } as TestEmailCommand;

    if (this.emailReceiver) {
      this.isSubmitting = true;

      this.emailTemplateConfigControllerService
        .testEmailPost(command)
        .subscribe(
          (res) => {
            this.isSubmitting = false;
            Swal.fire(
              "Success!",
              "Email Sent to " + this.emailReceiver,
              "success",
            );
          },
          (error) => {
            this.isSubmitting = false;
            Swal.fire("Error!", error?.error?.message, "error");
          },
        );
    }
  }

  cancel() {
    this.cancelled.emit();
    this.close();
  }
}
