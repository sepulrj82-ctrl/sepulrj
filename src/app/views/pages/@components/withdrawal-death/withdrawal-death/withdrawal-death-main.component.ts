import { Component, OnInit, ViewChild } from "@angular/core";
import { FormsModule, NgForm } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgIf,
  NgSwitch,
  NgSwitchCase,
} from "@angular/common";
import {
  NgbDateParserFormatter,
  NgbDateStruct,
  NgbInputDatepicker,
} from "@ng-bootstrap/ng-bootstrap";
import {
  AppConfigControllerService,
  AuthControllerService,
  BeneficiariesDto,
  ContributorAccount,
  EducationWithdrawal,
  SyncPreEligibilityDto,
  UserControllerService,
  WithdrawalDeath,
  WithdrawalHistory,
  WithdrawalPublicControllerService,
} from "@services/gen";
import { LangService } from "@services/lang.service";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import Swal from "sweetalert2";
import { WithdrawalDocumentComponent } from "@views/pages/@components/withdrawal2/component/withdrawal-document/withdrawal-document.component";
import { SweetAlertService } from "@services/sweet-alert.service";
import { SpinnerComponent } from "@views/pages/@shared/spinner/spinner.component";

import { CustomDateParserFormatter } from "@views/pages/@shared/custom-date-parser-formatter";
import { MyDidAuthOperation, MyDidService } from "@services/mydid-service";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import { environment } from "@env/environment";

@Component({
  selector: "app-main",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    NgSwitchCase,
    TranslatePipe,
    NgClass,
    NgSwitch,
    RouterLink,
    WithdrawalDocumentComponent,
    SpinnerComponent,
    NgbInputDatepicker,
    DatePipe,
  ],
  templateUrl: "./withdrawal-death-main.component.html",
  styleUrl: "./withdrawal-death-main.component.scss",
  providers: [
    { provide: NgbDateParserFormatter, useClass: CustomDateParserFormatter },
  ],
})
export class WithdrawalDeathMainComponent implements OnInit {
  isSubmitting: boolean = false;
  currentStep = 1;
  withdrawalDto: WithdrawalDeath;
  isConfirmed: boolean = false;
  contributorAccount: ContributorAccount;
  uuid;
  isLoading = false;
  isProd = environment.production;

  @ViewChild(WithdrawalDocumentComponent)
  withdrawalDocumentComponent!: WithdrawalDocumentComponent;

  @ViewChild("form") form!: NgForm;

  preEligibilityDto: SyncPreEligibilityDto[];
  ineligibleCodes;
  minDateStruct: NgbDateStruct;
  maxDateStruct: NgbDateStruct;
  verifiedDateStruct: NgbDateStruct;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private as: AuthControllerService,
    private us: UserControllerService,
    private tl: TranslateService,
    protected langService: LangService,
    private appConfigControllerService: AppConfigControllerService,
    private withdrawalPublicControllerService: WithdrawalPublicControllerService,
    private lang: LangService,
    private sweetAlertService: SweetAlertService,
    private mydid: MyDidService,
  ) {}

  ngOnInit(): void {
    this.getCalenderConfig();
    this.route.queryParams.subscribe((params) => {
      const idParam = params["id"];

      if (idParam != null) {
        this.uuid = idParam;
        this.getWithdrawal();
      } else {
        this.initWithdrawal();
      }
    });
  }

  isoStringToNgbDateStruct(isoString: string): NgbDateStruct | null {
    if (!isoString) return null;
    const date = new Date(isoString);
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  }

  ngbDateStructToMalaysiaISOString(dateStruct: NgbDateStruct): string {
    if (!dateStruct) return null;
    const jsDate = new Date(
      dateStruct.year,
      dateStruct.month - 1,
      dateStruct.day,
      0,
      0,
      0,
    );
    const offset = 8 * 60; // Malaysia GMT+8
    const tzDate = new Date(jsDate.getTime() + offset * 60 * 1000);
    const datePart = tzDate.toISOString().slice(0, 10);
    const timePart = tzDate.toISOString().slice(11, 19);
    return `${datePart}T${timePart}.000+08:00`;
  }

  getCalenderConfig() {
    const today = new Date();
    const lastYear = new Date();
    lastYear.setFullYear(today.getFullYear() - 1);

    this.minDateStruct = {
      day: lastYear.getDate(),
      month: lastYear.getMonth() + 1,
      year: lastYear.getFullYear(),
    };
    this.maxDateStruct = {
      day: today.getDate(),
      month: today.getMonth() + 1,
      year: today.getFullYear(),
    };
  }

  getWithdrawal() {
    this.withdrawalPublicControllerService
      .getWithdrawalByUuid3Get(
        this.uuid,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.withdrawalDto = res;
        this.verifiedDateStruct = this.isoStringToNgbDateStruct(
          this.withdrawalDto.terminationDate,
        );
        console.log(this.withdrawalDto);
      });
  }

  initWithdrawal() {
    this.withdrawalDto = {
      id: 0,
      withdrawalType: EwithdrawalTypeEnum.Death,
    };
  }

  onCheckUserValid() {}

  onCheckBeneficiaryValid() {
    this.isLoading = true;

    const iso = this.ngbDateStructToMalaysiaISOString(this.verifiedDateStruct);
    this.withdrawalDto.terminationDate = iso;

    let command = {
      beneficiaryIcNo: this.withdrawalDto?.beneficiaryIcNo,
      beneficiaryPhoneNo: this.withdrawalDto?.beneficiaryPhoneNo,
      contributorIcNo: this.withdrawalDto?.contributorIcNo,
      contributorMilitaryNo: this.withdrawalDto?.contributorMilitaryNo,
    };

    this.withdrawalPublicControllerService
      .checkContributorBeneficiaryValidCommand3Post(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.contributorAccount = res;
          this.getBeneficiaryList();
          this.isLoading = false;
        },
        (error) => {
          this.errorMessage(error?.error?.errorCode);
          this.isLoading = false;
        },
      );
  }

  checkWithdrawalAllEligibility() {
    const accountUuid = this.contributorAccount.accountUuid;

    this.withdrawalPublicControllerService
      .syncEndServicePreEligibility3Get(accountUuid, "body", false, {
        httpHeaderAccept: "application/json" as any,
      })
      .subscribe(
        (endService) => {
          // If response is an array, continue
          // const combined = Array.isArray(endService) ? endService : [];

          // Choose one of these two, based on your requirement:

          console.log(endService);
          // (A) For only Death type
          this.preEligibilityDto = endService.filter(
            (x) =>
              x.allowed === false &&
              x.withdrawalType === EwithdrawalTypeEnum.Death,
          );

          if (this.preEligibilityDto.length > 0) {
            const res = this.preEligibilityDto[0];
            if (res.allowed == false) {
              const listItems = (res?.reasons || [])
                .map(
                  (c) => `<li class="text-muted">${this.getCodeDesc(c)}</li>`,
                )
                .join("");

              const customHtml = `
              <div class="bg-danger bg-opacity-10 text-dark rounded-2 p-3">
                <div class="d-flex align-items-start gap-2">
                  <i class='bx bx-error-circle bx-sm text-danger mt-1'></i>
                  <div>
                    <div class="fw-semibold text-danger mb-1">Sila semak maklumat berikut:</div>
                    <ul class="mb-0 ps-3 small">
                      ${listItems || "<li>Tidak layak</li>"}
                    </ul>
                  </div>
                </div>
              </div>
            `;

              Swal.fire({
                icon: "error",
                title: "Tidak Layak",
                html: customHtml,
                confirmButtonText: "Kembali",
                customClass: { popup: "text-start" },
              });
            } else {
              this.onSaveDraft();
            }
          } else {
            console.log("12716721");
            this.onSaveDraft();
          }
          // // (B) For ALL ineligible types
          // this.preEligibilityDto = combined.filter((x) => x.allowed === false);
        },
        (error) => {
          console.error("Eligibility check failed", error);
        },
      );
  }

  beneficiariesDtos: BeneficiariesDto[];

  getBeneficiaryList() {
    const command = {
      contributorUuid:
        this.contributorAccount?.user?.userProfile?.contributorUuid,
    };
    this.withdrawalPublicControllerService
      .getListContributorBeneficiaryCommand3Post(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe((res) => {
        this.beneficiariesDtos = res;
        this.withdrawalDto.contributorName =
          this.contributorAccount?.user?.userProfile?.fullName;

        let bet = null;

        if (Array.isArray(this.beneficiariesDtos)) {
          bet = this.beneficiariesDtos.find(
            (x) =>
              String(x.identityNo).trim() ===
              String(this.withdrawalDto.beneficiaryIcNo).trim(),
          );
        }

        console.log("beneficiariesDtos");
        console.log(bet);

        if (bet) {
          this.withdrawalDto.beneficiaryName = bet.name;
          this.withdrawalDto.beneficiaryPhoneNo = bet.phone;
          this.withdrawalDto.beneficiaryAddress = bet.address1;
          this.withdrawalDto.beneficiaryEmail = bet.email;
          this.withdrawalDto.beneficiaryRelation = bet.relation;
        }

        this.checkWithdrawalAllEligibility();
      });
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

  nextStep(form: NgForm) {
    this.isSubmitting = true;

    if (form.invalid) {
      this.isSubmitting = false;
      // Mark semua sebagai touched supaya error keluar
      form.form.markAllAsTouched();
      // Paksa error keluar pada submit
      (form as any).submitted = true;

      return;
    }

    // this.currentStep++;

    if (this.currentStep == 1) {
      this.onDraft();
    } else if (this.currentStep == 2) {
      this.onDraft();
    } else if (this.currentStep == 3) {
      this.onDraft();
    }
  }

  onDraft() {
    this.isSubmitting = true;

    this.sweetAlertService.confirmAction("submit").then(
      (result) => {
        if (result.isConfirmed) {
          //Save profile
          if (this.currentStep == 1) {
            this.onCheckBeneficiaryValid();
          } else if (this.currentStep == 2) {
            this.withdrawalDocumentComponent.onSubmit();
          } else if (this.currentStep == 3) {
            this.onSaveDraft();
          }
        } else {
          this.isSubmitting = false;
        }
      },
      (error) => {
        this.isSubmitting = false;
      },
    );
  }

  previousStep() {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }

  prepareSaveDraft() {
    let _model = this.withdrawalDto;

    delete _model.creationTime;
    delete _model.updateTime;

    _model.withdrawalStatus = EducationWithdrawal.StatusEnum.Drafted;
    _model.contributorAccount = {
      id: this.contributorAccount.id,
    } as ContributorAccount;

    console.log("Final _model:", _model);
    console.log(this.withdrawalDto);

    return { withdrawal: _model };
  }

  onSaveDraft() {
    this.isLoading = true;
    const command = this.prepareSaveDraft();

    console.log(command);

    this.withdrawalPublicControllerService
      .upsertWithdrawalDeath3Post(
        command,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.withdrawalDto = res;

          console.log("test");
          console.log(this.withdrawalDto);

          this.redirectDraft();
          this.currentStep++;
          this.isLoading = false;
        },
        (error) => {
          this.isSubmitting = false;
          this.isLoading = false;
        },
      );
  }

  redirectDraft() {
    this.router.navigateByUrl(
      "/withdrawal-beneficiary?id=" + this.withdrawalDto["uuid"],
    );
  }

  onSubmit(form: NgForm) {
    this.isLoading = true;

    const command = {
      withdrawalUuid: this.withdrawalDto["uuid"],
    };

    this.sweetAlertService.confirmAction("submit").then((result) => {
      if (result.isConfirmed) {
        this.withdrawalPublicControllerService
          .submitWithdrawal3Post(
            command,
            "body",
            false,
            // bypass the literal-type check
            { httpHeaderAccept: "application/json" as any },
          )
          .subscribe(
            (res) => {
              if (res) {
                this.isLoading = false;
                this.router.navigateByUrl(
                  "/withdrawal-submission-beneficiary?withdrawalUuid=" +
                    res["uuid"],
                );
              }
            },
            (error) => {
              this.router.navigateByUrl("/withdrawal-beneficiary");
            },
          );
      } else {
        this.isSubmitting = false;
        this.isLoading = false;
      }
    });
  }

  onSubmitMydid(evt) {
    if (!this.form.form.controls["confirmed"].valid) {
      this.form.form.controls["confirmed"].markAllAsTouched();

      this.sweetAlertService.errorMessage(
        "create",
        "Sila tandakan kotak di bahagian 'Pengesahan & Deklarasi' untuk meneruskan.",
        "Pengesahan Diperlukan",
      );

      this.isLoading = false;
      return;
    }

    this.isLoading = true;

    const url = this.router.url;
    const successUrl =
      window.location.origin +
      `/withdrawal-submission-beneficiary?withdrawalUuid=${this.withdrawalDto["uuid"]}`;
    const errorUrl =
      window.location.origin +
      `/withdrawal-beneficiary?withdrawalUuid=${this.withdrawalDto["uuid"]}`;

    console.log(successUrl);
    this.mydid.redirectToMydid(
      MyDidAuthOperation.withdrawalBeneficiary,
      successUrl,
      errorUrl,
      {
        withdrawalUuid: this.withdrawalDto["uuid"],
      },
    );
  }

  getCodeDesc(code) {
    if (code) {
      return this.lang.getLcmsErrorMessage("eligibility." + code);
    } else {
      return "";
    }
  }

  onFormSuccess(evt) {
    this.withdrawalDto = evt;
    // only fires if child actually reported success
    this.isSubmitting = false;

    console.log("onFormSuccess");

    this.onSaveDraft();
  }

  onFormError() {
    // only fires if child actually reported success
    this.isSubmitting = false;
  }
}
