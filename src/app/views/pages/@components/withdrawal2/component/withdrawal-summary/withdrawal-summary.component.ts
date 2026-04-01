import {
  Component,
  EventEmitter,
  Input,
  Output,
  TemplateRef,
  ViewChild,
  OnInit,
} from "@angular/core";
import { FormatAddressPipe } from "../../../../../../core/pipe/format-address.pipe";
import {
  CurrencyPipe,
  DatePipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgSwitch,
  NgSwitchCase,
  NgIf,
} from "@angular/common";
import {
  BankCode,
  CommonControllerService,
  MessageTemplateConfigControllerService,
  StateCode,
  UserDto,
  WithdrawalController2Service,
  WithdrawalHistory,
} from "../../../../../../@services/gen";
import { FormsModule, NgForm } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../../../../../@services/auth-service";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import {
  MyDidAuthOperation,
  MyDidService,
} from "../../../../../../@services/mydid-service";
import { TranslatePipe } from "@ngx-translate/core";
import Swal from "sweetalert2";
import { PdfViewerModule } from "ng2-pdf-viewer";
import { LangService } from "@services/lang.service";

@Component({
  selector: "app-withdrawal-summary",
  standalone: true,
  imports: [
    FormatAddressPipe,
    KeyValuePipe,
    FormsModule,
    NgClass,
    NgForOf,
    NgIf,
    CurrencyPipe,
    NgSwitchCase,
    NgSwitch,
    DatePipe,
    SpinnerComponent,
    TranslatePipe,
    PdfViewerModule,
  ],
  templateUrl: "./withdrawal-summary.component.html",
  styleUrl: "./withdrawal-summary.component.scss",
})
export class WithdrawalSummaryComponent implements OnInit {
  @Input() userDto: UserDto;
  @Input() withdrawalDto: any;
  @Output() formSuccess = new EventEmitter<any>();
  isConfirmed = false;
  isConfirmed2 = false;
  isConfirmed3 = false;
  @ViewChild("form") form!: NgForm;
  @ViewChild("confirmationModal") confirmationModal!: TemplateRef<any>;
  isLoading = false;
  previewUrl: string | null = null;
  isKiosk = false;

  states: Array<StateCode> = [];
  banks: Array<BankCode> = [];

  checkboxDescription: String = "";
  checkbox1: String = "";
  checkbox2: String = "";
  checkbox3: String = "";

  educationList = [
    { code: "DIPLOMA", description: "Diploma" },
    { code: "DEGREE", description: "Ijazah" },
    { code: "MASTERS", description: "Ijazah Sarjana" },
    { code: "DOCTORATE", description: "PhD" },
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private withdrawalControllerService: WithdrawalController2Service,
    private modalService: NgbModal,
    private commonControllerService: CommonControllerService,
    private mydid: MyDidService,
    private messageTemplateConfigControllerService: MessageTemplateConfigControllerService,
    private lang: LangService,
  ) {
    this.getState();
    this.getBankCodes();
  }

  ngOnInit(): void {
    this.isKiosk = this.authService.getLoginType() === "kiosk";
    console.log("WithdrawalSummary isKiosk =", this.isKiosk);

    this.getDisclaimer();
  }

  getDisclaimer() {
    this.messageTemplateConfigControllerService
      .getMessageTemplateConfigByCodeGet("withdrawal.disclaimer.description")
      .subscribe((res) => {
        if (this.getCurrentLang() == "Malay") {
          this.checkboxDescription = res.msgBodyMs;
        } else {
          this.checkboxDescription = res.msgBodyEn;
        }
      });

    this.messageTemplateConfigControllerService
      .getMessageTemplateConfigByCodeGet("withdrawal.disclaimer.checkbox1")
      .subscribe((res) => {
        if (this.getCurrentLang() == "Malay") {
          this.checkbox1 = res.msgBodyMs;
        } else {
          this.checkbox1 = res.msgBodyEn;
        }
      });

    this.messageTemplateConfigControllerService
      .getMessageTemplateConfigByCodeGet("withdrawal.disclaimer.checkbox2")
      .subscribe((res) => {
        if (this.getCurrentLang() == "Malay") {
          this.checkbox2 = res.msgBodyMs;
        } else {
          this.checkbox2 = res.msgBodyEn;
        }
      });

    this.messageTemplateConfigControllerService
      .getMessageTemplateConfigByCodeGet("withdrawal.disclaimer.checkbox3")
      .subscribe((res) => {
        if (this.getCurrentLang() == "Malay") {
          this.checkbox3 = res.msgBodyMs;
        } else {
          this.checkbox3 = res.msgBodyEn;
        }
      });
  }

  getCurrentLang() {
    return this.lang.currentLocale;
  }

  getState() {
    this.commonControllerService.getStatesGet().subscribe(
      (res) => {
        this.states = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getBankCodes() {
    this.commonControllerService.getBanksGet().subscribe(
      (res) => {
        this.banks = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  onSubmit() {
    this.isLoading = true;
    if (
      !this.form.form.controls["confirmed"].valid ||
      !this.form.form.controls["confirmed2"].valid ||
      !this.form.form.controls["confirmed3"].valid
    ) {
      this.form.form.controls["confirmed"].markAllAsTouched();
      this.form.form.controls["confirmed2"].markAllAsTouched();
      this.form.form.controls["confirmed3"].markAllAsTouched();

      this.sweetAlertService.errorMessage(
        "create",
        "Sila tandakan kotak di bahagian 'Pengesahan & Deklarasi' untuk meneruskan.",
        "Pengesahan Diperlukan",
      );

      this.isLoading = false;
      return;
    }

    this.sweetAlertService.confirmAction("submit").then((result) => {
      if (result.isConfirmed) {
        const command = {
          withdrawalUuid: this.withdrawalDto?.["uuid"],
          isChecked1: this.isConfirmed,
          isChecked2: this.isConfirmed2,
          isChecked3: this.isConfirmed3,
        };

        this.withdrawalControllerService
          .submitWithdrawalPost(command)
          .subscribe(
            (res) => {
              this.isLoading = false;

              this.router.navigateByUrl(
                "/withdrawal2/submission?withdrawalUuid=" +
                  this.withdrawalDto.uuid,
              );
            },
            (error) => {
              this.isLoading = false;
            },
          );
      } else {
        this.isLoading = false;
      }
    });
  }

  onSubmitMyDid() {
    if (
      !this.form.form.controls["confirmed"].valid ||
      !this.form.form.controls["confirmed2"].valid ||
      !this.form.form.controls["confirmed3"].valid
    ) {
      this.form.form.controls["confirmed"].markAllAsTouched();
      this.form.form.controls["confirmed2"].markAllAsTouched();
      this.form.form.controls["confirmed3"].markAllAsTouched();

      this.sweetAlertService.errorMessage(
        "create",
        "Sila tandakan kotak di bahagian 'Pengesahan & Deklarasi' untuk meneruskan.",
        "Pengesahan Diperlukan",
      );

      this.isLoading = false;
      return;
    }

    this.onMyDID();
  }

  onMyDID() {
    const url = this.router.url;
    const successUrl =
      window.location.origin +
      `/withdrawal2/submission?withdrawalUuid=${this.withdrawalDto["uuid"]}`;
    const errorUrl =
      window.location.origin +
      `/withdrawal2/start?id=${this.withdrawalDto["uuid"]}`;

    console.log(successUrl);
    this.mydid.redirectToMydid(
      MyDidAuthOperation.withdrawal,
      successUrl,
      errorUrl,
      {
        withdrawalUuid: this.withdrawalDto["uuid"],
      },
    );
  }

  openConfirmationModal() {
    this.modalService
      .open(this.confirmationModal, {
        size: "lg",
        scrollable: true,
        centered: true,
        windowClass: "modal-fade-in",
      })
      .result.then(
        (result) => {
          // Handle confirmation (user clicked "Confirm")
          if (result === "confirm") {
            // Do something confirmed
          }
        },
        (reason) => {
          // Handle dismiss (user closed, clicked "Cancel" or outside)
          // Optional: handle cancel
        },
      );
  }

  getBankIdType(id) {
    if (id == 0) {
      return "NRIC";
    } else {
      return "MILITARY NO";
    }
  }

  getEducationDescription(code): string {
    const found = this.educationList?.find((s) => s.code == code);
    return found?.description || "-";
  }

  getBankStateDescription(code): string {
    const found = this.states?.find((s) => s.code == code);
    return found?.description || this.withdrawalDto?.bankStateCode || "-";
  }

  getBankNameDescription(code): string {
    const found = this.banks?.find((b) => b.code == code);
    return found?.description || this.withdrawalDto?.bankBankCode || "-";
  }

  onClickDocument(url: string, event: MouseEvent): void {
    console.log("Click document masuk ke tak:", { url, isKiosk: this.isKiosk });

    if (!url) return;

    if (this.isKiosk) {
      // Kiosk: buka popup je
      event.preventDefault();
      this.previewUrl = url;
      console.log("Preview URL set to:", this.previewUrl);
    }
    // Normal user: biar browser buka tab baru guna target="_blank"
  }
}
