import { Component, EventEmitter, Input, OnInit, Output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import {
    DatePipe,
    NgClass,
    NgForOf,
    NgIf,
    NgSwitch,
    NgSwitchCase, UpperCasePipe,
} from "@angular/common";
import {
  ApiResponseDto,
  AppConfigControllerService,
  AuthControllerService,
  UserControllerService,
  UserDto,
  VerifyOtpCommand,
  VerifyPasswordCommand,
} from "../../../../@services/gen";
import Swal from "sweetalert2";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { LangService } from "../../../../@services/lang.service";
import { BtnSpinnerComponent } from "../btn-spinner/btn-spinner.component";
import MsgTypeEnum = UserDto.MsgTypeEnum;
import {
  MyDidAuthOperation,
  MyDidService,
} from "../../../../@services/mydid-service";
import { Router } from "@angular/router";
import {BtnProcessComponent} from "../btn-process/btn-process.component";
import {EncryptionService} from "../../../../@services/encryption.service";

@Component({
  selector: "app-otp",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    DatePipe,
    NgClass,
    BtnSpinnerComponent,
    TranslatePipe,
    NgForOf,
    NgSwitchCase,
    NgSwitch,
    UpperCasePipe,
    BtnProcessComponent,
  ],
  templateUrl: "./otp.component.html",
  styleUrl: "./otp.component.scss",
})
export class OtpComponent implements OnInit {
  @Output() otpSubmitted = new EventEmitter<ApiResponseDto>();
  @Output() cancelled = new EventEmitter<void>();
  @Input() currentUserDto: UserDto;
  @Input() methods: any;
  userDto: UserDto;
  otpMethods = [];
  otpCode: string = "";
  isVisible: boolean = false;
  isRequesting: boolean = false;
  isSubmitting: boolean = false;
  currentStep = 1;
  selectedMethod: string;
  showPasswordField: boolean = false;
  //Translate
  otpEmailStatus: boolean;
  otpEmailMsg: string;
  otpSmsStatus: boolean;
  otpSmsMsg: string;
  sendOTPMsg: string;
  timeLeft: number = 600; // Start time in seconds
  timer: any;
  isTimerRunning: boolean = false;
  otpExpiryDate: Date;
  translation: any;
  isSecureWord: boolean = false;
  passwordVisible1: boolean = false;
  showErrorMessage: boolean = false;
  errorLoginMessage: string = "";
  isShowSecureWord: boolean = false;
  isEdit: boolean = false;
  verifyPasswordReq: VerifyPasswordCommand = {
    userUuid: "",
    password: "",
    secureWord: "",
  };

  otpDigits: string[] = ['', '', '', '', '', ''];  // Array to hold OTP digits

  constructor(
    private userControllerService: UserControllerService,
    private appConfigControllerService: AppConfigControllerService,
    private tl: TranslateService,
    protected langService: LangService,
    protected as: AuthControllerService,
    private router: Router,
    private mydid: MyDidService,
    private encryptionService: EncryptionService
  ) {}

  ngOnInit(): void {
    this.translateLabel();
  }

  getTimeoutOTP() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("otp.timeout")
      .subscribe(
        (res) => {
          this.timeLeft = +res?.value;
        },
        (error) => {
          this.timeLeft = 600;
        },
      );
  }

  maskEmail(email: string): string {
    if (!email || !email.includes('@')) return '';

    const [name, domain] = email.split('@');
    const visible = name.slice(0, 3);
    const maxLength = 10;
    const maskedLength = Math.max(Math.min(maxLength - visible.length, name.length - visible.length), 1);

    return visible + '*'.repeat(maskedLength) + '@' + domain;
  }


  maskPhone(phone: string): string {
    if (phone.length <= 4) return "*".repeat(phone.length);
    return phone.slice(0, 3) + "*".repeat(phone.length - 6) + phone.slice(-3);
  }

  otpOptions() {
    console.log(this.methods);
    for (const method of this.methods) {
      if (method == "EMAIL") {
        this.selectedMethod = "EMAIL";

        this.otpMethods.push({
          label:
            "Hantar E-mel (" +
            this.maskEmail(this.currentUserDto?.userProfile?.email) + ")",
          value: MsgTypeEnum.Email,
          disabled: this.currentUserDto?.userProfile?.email ? false : true,
        });
      } else if (method == "SMS") {
        this.selectedMethod = "SMS";
        this.otpMethods.push({
          label:
            "Hantar SMS (" +
            this.maskPhone(this.currentUserDto?.userProfile?.phone) + ")",
          value: MsgTypeEnum.Sms,
          disabled: this.currentUserDto?.userProfile?.phone ? false : true,
        });
      } else if (method == "SECUREWORD") {
        this.isShowSecureWord = true;
        this.currentStep = 2;
      } else if (method == "UPDATE") {
        this.isEdit = true;
      }

      if (this.otpMethods && this.otpMethods.length > 0) {
        if (this.otpMethods[0].value == MsgTypeEnum.Email) {
          this.selectedMethod = "EMAIL";
        } else if (this.otpMethods[0].value == MsgTypeEnum.Sms) {
          this.selectedMethod = "SMS";
        }
      }
    }
  }

  translateLabel() {
    this.tl.stream("init.token").subscribe((res: string) => {
      this.translation = this.tl.instant([
        "" + "auth.register.profileDetail.btnRegister",
        "error.auth.otp.sendCodeMsg",
      ]);
      this.sendOTPMsg = this.translation["error.auth.otp.sendCodeMsg"];
    });
  }

  open() {
    this.isVisible = true;
    this.otpCode = "";
    this.isSubmitting = false;
    this.isRequesting = false;
    this.otpCode = null;
    this.isTimerRunning = false;
    this.otpEmailStatus = false;
    this.otpEmailMsg = "";
    this.otpSmsStatus = false;
    this.otpSmsMsg = "";
    this.otpOptions();
    this.getTimeoutOTP();
  }

  getProfile() {
    this.userControllerService.getUserByUuidGet(this.currentUserDto.uuid).subscribe(
      (res) => {
        this.userDto = res;
        this.startTimerFromExpiry();
      },
      (error) => {},
    );
  }

  close() {
    this.isVisible = false;
    this.resetOtpOptions();
  }

  sendOtp() {
    console.log(`OTP sent via ${this.selectedMethod}`);
    if (this.selectedMethod) {
      this.onRequestOtp();
    }
    this.currentStep++;
  }

  async onRequestOtp() {
    if (this.isRequesting) {
      return;
    } else {
      this.isRequesting = true;
    }

    let msgType: any = this.selectedMethod;

    let receiver;
    if (msgType === "EMAIL") {
      receiver = this.currentUserDto?.userProfile?.email;
    } else {
      receiver = this.currentUserDto?.userProfile?.phone;
    }

    const encryptedReceiver = await this.encryptionService.encryptGcm(receiver);

    this.userControllerService
      .generateProfileOtpPost(this.currentUserDto.uuid, encryptedReceiver, msgType)
      .subscribe(
        (res) => {
          if (msgType === "EMAIL") {
            this.otpEmailStatus = true;
            this.langService.currentLocale == 'Malay' ?
                this.otpEmailMsg = '6 digit OTP telah dihantar ke<br>' + this.maskEmail(this.currentUserDto?.userProfile?.email) :
                this.otpEmailMsg = '6 digits OTP sent to<br>' + this.maskEmail(this.currentUserDto?.userProfile?.email)
          } else {
            this.otpSmsStatus = true;
            this.langService.currentLocale == 'Malay' ?
              this.otpSmsMsg = '6 digit OTP telah dihantar ke<br>' + this.maskPhone(this.currentUserDto?.userProfile?.phone) :
                this.otpSmsMsg = '6 digits OTP sent to<br>' + this.maskPhone(this.currentUserDto?.userProfile?.phone)
          }
          this.getProfile();
        },
        (error) => {
          this.otpEmailStatus = false;
          this.otpEmailMsg = this.errorMessage(error?.error?.errorCode);
          this.otpSmsStatus = false;
          this.otpSmsMsg = this.errorMessage(error?.error?.errorCode);

          this.errorMessage(error?.error?.errorCode, true);
          this.getProfile();
        },
      );
  }

  verifyOtp() {
    if (!this.otpCode || this.otpCode.length < 6) {
      return;
    }

    if (this.isSubmitting) {
      return;
    } else {
      this.isSubmitting = true;
    }

    let command = {
      otp: this.otpCode,
      userUuid: this.currentUserDto.uuid,
      method: this.selectedMethod,
      phone: this.currentUserDto.userProfile.phone,
      email: this.currentUserDto.userProfile.email,
    } as VerifyOtpCommand;

    if (this.otpCode) {
      this.userControllerService.verifyProfileOtpPost(command).subscribe(
        (res) => {
          this.otpSubmitted.emit(res);
          this.isSubmitting = false;
          this.close();
          this.resetOtpOptions();
        },
        (error) => {
          this.isSubmitting = false;
          this.errorMessage(error?.error?.errorCode, true);
        },
      );
    }
  }

  cancel() {
    this.isVisible = false;
    this.otpMethods = [];
    this.cancelled.emit();
    this.showPasswordField = false;
    this.close();
  }

  back() {
    this.currentStep--;
  }

  startTimerFromExpiry(): void {
    this.otpExpiryDate = new Date(this.userDto.otpExpiry);

    const now = new Date();
    const diffInMs = this.otpExpiryDate.getTime() - now.getTime();
    this.timeLeft = Math.floor(diffInMs / 1000);

    if (this.timeLeft > 0) {
      this.startTimer();
    } else {
      this.timeLeft = 0;
      this.stopTimer();
      // Maybe notify the user that OTP has expired
    }
  }

  startTimer(): void {
    this.isTimerRunning = true;
    console.log(this.timeLeft);
    this.timer = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
      } else {
        this.stopTimer();
      }
    }, 1000);
  }

  stopTimer(): void {
    this.isTimerRunning = false;
    this.isRequesting = false;
    this.otpEmailStatus = false;
    this.otpSmsStatus = false;
    this.isRequesting = false;
    clearInterval(this.timer);
  }

  // Helper method to format time as MM:SS
  getFormattedTime(): string {
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = this.timeLeft % 60;
    return `${this.padZero(minutes)}:${this.padZero(seconds)}`;
  }

  // Helper method to add leading zero to single-digit numbers
  padZero(value: number): string {
    return value < 10 ? `0${value}` : `${value}`;
  }

  resetOtpOptions() {
    this.otpMethods = [];
    this.currentStep = 1;
    this.isSecureWord = false;
    this.otpCode = "";
    this.verifyPasswordReq.password = "";
  }

  validatePassword() {
    if (this.isSubmitting) {
      this.isSubmitting = false;
      return;
    } else {
      this.isSubmitting = true;
    }

    if (!this.verifyPasswordReq.password) {
      this.isSubmitting = false;
      return;
    }

    this.as
      .verifyPasswordPost({
        userUuid: this.currentUserDto.uuid,
        password: this.verifyPasswordReq.password,
        secureWord: this.currentUserDto.secureWord,
      })
      .subscribe(
        (res) => {
          this.isSubmitting = false;
          this.currentStep++;
          this.showPasswordField = false;
        },
        (res) => {
          this.isSubmitting = false;
          this.errorLoginMessage = this.errorMessage(res?.error?.errorCode);
          this.errorMessage(res?.error?.errorCode, true);
          this.showErrorMessage = true;
        },
      );
  }

  errorMessage(errorCode, isModal?) {
    const errorMessage = this.langService.getBackendErrorMessage(errorCode);

    if (isModal) {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        errorMessage,
        "error",
      );
    }

    return errorMessage;
  }

  onMyDID() {
    const url = this.router.url;
    const successUrl = window.location.origin + `${url}`;
    const errorUrl = window.location.origin + `${url}`;

    this.mydid.redirectToMydid(
      MyDidAuthOperation.profile,
      successUrl,
      errorUrl,
      {
        userDto: this.currentUserDto,
      },
    );
  }

  onSelectOtp() {
    this.showPasswordField = true
  }

  // Triggered when the input changes
  onOtpInputChange(index: number) {
    // You can handle additional logic when the OTP input changes (like moving focus to the next field)
    if (this.otpDigits[index].length === 1 && index < 5) {
      // Move focus to the next input if the current one is filled
      const nextInput = document.getElementById('otpInput' + (index + 1)) as HTMLInputElement;
      if (nextInput) nextInput.focus();
    }
  }

  // Handle focus to automatically select content
  focusInput(index: number) {
    setTimeout(() => {
      const input = document.getElementById('otpInput' + index) as HTMLInputElement;
      input?.select();
    }, 100);
  }

  // Handle blur
  blurInput(index: number) {
    // Optional: handle the blur event logic here
  }

}
