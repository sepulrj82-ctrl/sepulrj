import {NgClass, NgForOf, NgIf, NgSwitch, NgSwitchCase,} from "@angular/common";
import {Component, HostListener, OnDestroy, OnInit, ViewChild} from "@angular/core";
import {Router} from "@angular/router";
import {
    AppConfigControllerService,
    AuthControllerService,
    SignupRequestDto,
    SignupVerifyOtpCommand,
    UserDto,
} from "@services/gen";
import {FormsModule, NgForm, ReactiveFormsModule} from "@angular/forms";
import Swal from "sweetalert2";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {validatePassword} from "@core/validators/password-validator";
import {validateSecureWord} from "@core/validators/secure-word-validator";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle,} from "@ng-bootstrap/ng-bootstrap";
import {LangService, LanguageData, LanguageType,} from "@services/lang.service";
import {SweetAlertService} from "@services/sweet-alert.service";
import {CircleStepperComponent} from "@views/pages/@shared/circle-stepper/circle-stepper.component";

@Component({
    selector: "app-register",
    standalone: true,
    imports: [
        NgClass,
        NgForOf,
        NgIf,
        FormsModule,
        NgSwitchCase,
        ReactiveFormsModule,
        NgSwitch,
        BtnSpinnerComponent,
        TranslatePipe,
        NgbDropdown,
        NgbDropdownMenu,
        NgbDropdownToggle,
        CircleStepperComponent,
    ],
    templateUrl: "./register.component.html",
    styleUrl: "./register.component.scss",
})
export class RegisterComponent implements OnInit, OnDestroy {
    @ViewChild('registerForm') registerFormRef!: NgForm;

    signupRequest: SignupRequestDto = {
        fullName: "",
        username: "",
        password: "",
        confirmPassword: "",
        secureWord: "",
        phone: "",
        email: "",
        militaryNo: "",
    };
    signUpOtp: SignupVerifyOtpCommand = {
        otp: "",
        uuid: "",
    };
    user: UserDto;
    otp: string = "";
    passwordVisible1: boolean = false;
    passwordVisible2: boolean = false;
    passwordMismatch: boolean = false;
    isSubmitting: boolean = false;
    isOTPRequesting: boolean = false;
    isOTPSubmitting: boolean = false;
    isOTPSent: boolean = false;
    isFirstOTPSent: boolean = false;
    passwordErrors: string[] = [];
    secureWordError: string[] = [];
    currentStep = 1;
    timeLeft: number = 600; // Start time in seconds
    timer: any;
    isTimerRunning: boolean = false;
    currentLocale: string = "";
    languageList: LanguageData[] = [
        {code: "en", flag: "uk", label: "EN", value: LanguageType.English},
        {code: "ms", flag: "my", label: "BM", value: LanguageType.Malay},
    ];
    //Translate
    titleSuccess: string;
    sendOTPMsg: string;
    successOTPMsg: string;
    progress: number = 25;

    constructor(
        private router: Router,
        private as: AuthControllerService,
        private tl: TranslateService,
        protected langService: LangService,
        private sa: SweetAlertService,
        private appConfigControllerService: AppConfigControllerService,
    ) {
    }


    ngOnInit(): void {
        this.translateLabel();
        this.getTimeoutOTP();
        this.updateProgressbar();
        this.langService.onLangChange(() => this.translateLabel());
    }

    @HostListener('window:beforeunload', ['$event'])
    pageUnload(event: BeforeUnloadEvent) {
        if (this.registerFormRef?.form.dirty) {
            event.preventDefault();
            event.returnValue = 'Anda mempunyai perubahan yang tidak disimpan!'; // does not work
        }
    }

    translateLabel() {
        this.titleSuccess = this.langService.get("error.success");
        this.sendOTPMsg = this.langService.get("error.auth.otp.sendCodeMsg");
        this.successOTPMsg = this.langService.get("error.auth.otp.successMsg");
    }

    ngOnDestroy(): void {
        if (this.timer) {
            clearInterval(this.timer); // Clear the interval when the component is destroyed
        }
    }

    validateMismatchPasswords() {
        this.passwordMismatch =
            this.signupRequest.password !== this.signupRequest.confirmPassword;
    }

    validatePassword() {
        this.validateMismatchPasswords();
        this.passwordErrors = validatePassword(
            this.tl,
            this.signupRequest.password,
        );
    }

    validateNewSecureWord() {
        const newSecureWord = this.signupRequest.secureWord;
        this.secureWordError = validateSecureWord(this.tl, newSecureWord);
    }

    errorMessage(errorCode) {
        console.log(errorCode);
        const errorMessage = this.langService.getBackendErrorMessage(errorCode);

        Swal.fire(
            this.langService.getBackendErrorMessage("error"),
            errorMessage,
            "error",
        );
    }

    prepare(): any {
        let _model: SignupRequestDto = {
            ...this.signupRequest,
            uuid: this.signUpOtp.uuid,
        } as SignupRequestDto;
        return _model;
    }

    createSignup() {
        if (this.isSubmitting) {
            return;
        }

        this.isSubmitting = true;
        const _data = this.prepare();

        this.as.signupPost(_data).subscribe(
            (res: any) => {
                this.user = res.data.user;
                this.signUpOtp.uuid = res.data.uuid;
                this.isSubmitting = false;
                this.currentStep++;
                this.updateProgressbar()
                this.requestOtp();
            },
            (error) => {
                this.isSubmitting = false;

                this.errorMessage(error?.error?.errorCode);
            },
        );
    }

    requestOtp() {
        if (this.isOTPRequesting) {
            return;
        }

        this.isOTPRequesting = true;
        this.isOTPSent = false;
        this.as.generateOtpPost(this.signUpOtp.uuid).subscribe(
            (res) => {
                Swal.fire(res.status, res.message, "success");
                this.isTimerRunning = true;
                this.isOTPSent = true;
                this.isFirstOTPSent = true;
                this.startTimer();
            },
            (error) => {
                this.isOTPRequesting = false;
                this.errorMessage(error?.error?.errorCode);
            },
        );
    }

    verifyOtp(otp: string) {
        let command: SignupVerifyOtpCommand = {
            uuid: this.user.registrationUuid,
            otp: otp,
        };

        this.isOTPSubmitting = true;

        this.as.verifyOtpPost(command).subscribe(
            (data) => {
                this.isOTPSubmitting = false;
                Swal.fire(this.titleSuccess, this.successOTPMsg, "success");
                this.currentStep++;
                this.updateProgressbar();
            },
            (error) => {
                this.isOTPSubmitting = false;
                this.errorMessage(error?.error?.errorCode);
            },
        );
    }

    private updateProgressbar() {
        this.progress = this.currentStep * 100 / 4;
    }

    confirmSignup() {
        if (this.isSubmitting) {
            return;
        }

        this.isSubmitting = true;

        this.as.signupPost(this.prepare()).subscribe(
            (res: any) => {
                this.as
                    .confirmSignupPost({
                        uuid: this.user.registrationUuid,
                    })
                    .subscribe(
                        (res: any) => {
                            this.isSubmitting = false;
                            this.currentStep++;
                            this.updateProgressbar()
                            this.sa.promptSuccessRegister();
                            this.router.navigateByUrl("/auth/login");
                        },
                        (error) => {
                            this.isSubmitting = false;
                            this.errorMessage(error?.error?.errorCode);
                        },
                    );
            },
            (error) => {
                this.isSubmitting = false;
                this.errorMessage(error?.error?.errorCode);
            },
        );
    }

    onPreviousStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.updateProgressbar();
        }
    }

    onNextStep() {
        if (this.registerFormRef) {
            this.nextStep(this.registerFormRef);
        }
    }

    nextStep(form: NgForm) {
        if (this.currentStep === 1) {
            if (
                form.form.get("username").invalid ||
                form.form.get("militaryNo").invalid ||
                form.form.get("email").invalid
            ) {
                form.form.markAllAsTouched();
                this.isSubmitting = false;
                return;
            } else {
                this.createSignup();
            }
        } else if (this.currentStep === 2) {
            if (form.form.get("otp").invalid) {
                this.isSubmitting = false;
                return;
            }
            this.requestOtp();
        } else if (this.currentStep === 3) {
            if (
                form.form.get("password").invalid ||
                form.form.get("confirmPassword").invalid ||
                form.form.get("secureWord").invalid
            ) {
                form.form.markAllAsTouched();
                this.isSubmitting = false;
                return;
            }
        }
    }

    onReset(form: NgForm) {
        this.signupRequest = {
            fullName: "",
            username: "",
            password: "",
            confirmPassword: "",
            secureWord: "",
            phone: "",
            email: "",
            militaryNo: "",
        };

        this.passwordErrors = [];
        form.form.markAsUntouched();
    }

    censorWord(str: any) {
        return str[0] + "*".repeat(str.length - 2) + str.slice(-1);
    }

    startTimer(): void {
        this.isTimerRunning = true;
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
        this.isOTPRequesting = false;
        this.isOTPSent = false;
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

    // todo (translation)
    backToLogin() {
        if (this.registerFormRef?.form.dirty) {
            Swal.fire({
                title: 'Adakah anda pasti untuk kembali ke log masuk?',
                text: 'Anda mempunyai perubahan yang tidak disimpan!',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#d33',
                confirmButtonText: 'Teruskan Pendaftaran',
                cancelButtonText: 'Ya, Kembali ke Log Masuk'
            }).then((result) => {
                if (!result.isConfirmed) {
                    this.router.navigateByUrl("/auth/login");
                }
            });
        } else {
            this.router.navigateByUrl("/auth/login");
        }
    }
}
