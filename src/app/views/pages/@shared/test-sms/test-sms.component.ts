import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgIf } from "@angular/common";
import {
  SmsTemplateConfigControllerService,
  SendSmsCommand,
} from "../../../../@services/gen";
import Swal from "sweetalert2";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { LangService } from "../../../../@services/lang.service";
import { BtnSpinnerComponent } from "../btn-spinner/btn-spinner.component";

@Component({
  selector: "app-test-sms",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    DatePipe,
    NgClass,
    BtnSpinnerComponent,
    TranslatePipe,
  ],
  templateUrl: "./test-sms.component.html",
  styleUrl: "./test-sms.component.scss",
})
export class TestSmsComponent implements OnInit {
  @Output() smsSubmitted = new EventEmitter<boolean>();
  @Output() cancelled = new EventEmitter<void>();
  @Input() smsCode: String;

  isVisible: boolean = false;
  isSubmiting: boolean = false;

  fullName;
  smsReceiver;
  otpCode;

  constructor(
    private smsTemplateConfigControllerService: SmsTemplateConfigControllerService,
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
    if (this.isSubmiting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmiting = false;
      return;
    }

    console.log("Test");
    let command = {
      smsCode: this.smsCode,
      fullName: this.fullName,
      recipientPhoneNumber: this.smsReceiver,
      otpCode: this.otpCode,
    } as SendSmsCommand;

    if (this.smsReceiver) {
      this.isSubmiting = true;

      this.smsTemplateConfigControllerService
        .sendSmsPost(command)
        .subscribe(
          (res) => {
            this.isSubmiting = false;
            Swal.fire("Success!", "SMS Sent to " + this.smsReceiver, "success");
          },
          (error) => {
            this.isSubmiting = false;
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
