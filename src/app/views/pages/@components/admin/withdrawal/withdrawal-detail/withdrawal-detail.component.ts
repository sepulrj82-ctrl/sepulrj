import { Component, OnInit } from "@angular/core";
import { CardComponent } from "@views/pages/@shared/card/card/card.component";
import { CardContentComponent } from "@views/pages/@shared/card/card-content/card-content.component";
import {
  CurrencyPipe,
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  NgSwitchDefault,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { LangService } from "@services/lang.service";
import {
  Withdrawal,
  WithdrawalController2Service,
  WithdrawalHistory,
} from "@services/gen";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import { WithdrawalExtended } from "@models/withdrawal-extended.model";
import { CardHeaderComponent } from "@views/pages/@shared/card/card-header/card-header.component";
import { CardFooterComponent } from "@views/pages/@shared/card/card-footer/card-footer.component";
import { BtnProcessComponent } from "@views/pages/@shared/btn-process/btn-process.component";
import {
  NgbNav,
  NgbNavContent,
  NgbNavItem,
  NgbNavLink,
  NgbNavOutlet,
} from "@ng-bootstrap/ng-bootstrap";
import Swal from "sweetalert2";
import { AuthService } from "@services/auth-service";

@Component({
  selector: "app-withdrawal-detail",
  standalone: true,
  imports: [
    CardComponent,
    CardContentComponent,
    TranslatePipe,
    NgClass,
    DatePipe,
    CurrencyPipe,
    CardHeaderComponent,
    NgSwitch,
    CardFooterComponent,
    BtnProcessComponent,
    RouterLink,
    NgIf,
    NgForOf,
    NgSwitchCase,
    NgSwitchDefault,
    NgbNav,
    NgbNavContent,
    NgbNavLink,
    NgbNavItem,
    NgbNavOutlet,
  ],
  templateUrl: "./withdrawal-detail.component.html",
  styleUrl: "./withdrawal-detail.component.scss",
})
export class WithdrawalDetailComponent implements OnInit {
  isLoading = false;
  withdrawal: WithdrawalExtended;
  uuid;
  isSubmitting: boolean;
  contributorMilitaryNo: string;
  contributorIcNo: string;
  contributorName: string;
  activeTab: number = 1;
  showDetails = false;
  showBody = false;
  userDto: any;

  integration: {
    success: boolean;
    category?: string;
    time?: string;
    endpoint?: string;
    status?: string;
    exception?: string;
    message?: string;
    responseBody?: string;
    payload?: string;
    raw?: string;
  } | null = null;

  constructor(
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    protected langService: LangService,
    private withdrawalController2Service: WithdrawalController2Service,
  ) {
    this.route.queryParams.subscribe((params) => {
      this.uuid = params["uuid"] ? params["uuid"] : null;

      this.getWithdrawal();
    });
  }

  ngOnInit(): void {
    this.userDto = this.authService.getUser();
  }

  getWithdrawal() {
    this.withdrawalController2Service
      .getWithdrawalByUuidGet(
        this.uuid,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.withdrawal = res;
          this.populateAdditionalInfo(res);
          this.setIntegrationLog(
            this.withdrawal?.withdrawalLatestHistory?.error,
          );
        },
        (error) => {},
      );
  }

  private populateAdditionalInfo(res: Withdrawal) {
    if (res.withdrawalType === EwithdrawalTypeEnum.Death) {
      let userProfile = this.withdrawal.contributorAccount.user.userProfile;
      this.contributorMilitaryNo = userProfile.militaryNo;
      this.contributorIcNo = userProfile.icNo;
      this.contributorName = userProfile.fullName;
    }
  }

  getDisplayStatus(item: any) {
    const withdrawalStatus = item?.withdrawalStatus;
    if (withdrawalStatus) {
      if (withdrawalStatus === "PAID") {
        return "dashboard.status.paid";
      } else if (withdrawalStatus === "SUCCESS") {
        return "dashboard.status.success";
      } else if (withdrawalStatus === "REJECTED") {
        return "dashboard.status.rejected";
      } else {
        return "dashboard.status.inProcess"; // generic status
      }
    } else {
      return "dashboard.status.inProcess"; // generic status
    }
  }

  getBadgeClass(item: any): string {
    if (item?.withdrawalStatus) {
      if (item?.withdrawalStatus === "PAID") {
        return "bg-primary";
      } else if (item?.withdrawalStatus === "SUCCESS") {
        return "bg-success";
      } else if (item?.withdrawalStatus === "REJECTED") {
        return "bg-danger";
      } else {
        return "bg-warning text-dark";
      }
    } else {
      return "bg-warning text-dark";
    }
  }

  getDisplayStatusLcms(item: any): string {
    switch (item) {
      case "APPROVED":
        return "dashboard.statusLcms.approved";
      case "SUBMITTED":
        return "dashboard.statusLcms.approved";
      case "PAID":
        return "dashboard.statusLcms.paid";
      case "REJECTED":
        return "dashboard.statusLcms.rejected";
      case "REQUESTED":
        return "dashboard.statusLcms.requested";
      case "CANCELLED":
        return "dashboard.statusLcms.cancelled";
      case "REMOVED":
        return "dashboard.statusLcms.removed";
      case "IN_PROGRESS":
        return "dashboard.statusLcms.inProcess";
      case "PROCESSING":
        return "dashboard.statusLcms.processing";
      default:
        return "dashboard.statusLcms.inProcess"; // fallback/generic
    }
  }

  getBadgeClassLcms(item: any): string {
    switch (item) {
      case "PAID":
        return "bg-primary";
      case "APPROVED":
      case "SUBMITTED":
        return "bg-success";
      case "IN_PROGRESS":
        return "bg-info text-white";
      case "PROCESSING":
        return "bg-warning text-dark"; // fallback
      case "REQUESTED":
        return "bg-secondary text-white";
      case "REJECTED":
      case "CANCELLED":
      case "REMOVED":
        return "bg-danger";
      default:
        return "bg-warning text-dark"; // fallback
    }
  }

  getWithdrawalTypeString(withdrawalType: EwithdrawalTypeEnum): string {
    switch (withdrawalType) {
      case EwithdrawalTypeEnum.Hajj:
        return "Haji";
      case EwithdrawalTypeEnum.Death:
        return "Kematian";
      case EwithdrawalTypeEnum.Disability:
        return "Hilang Upaya";
      case EwithdrawalTypeEnum.Housing:
        return "Perumahan";
      case EwithdrawalTypeEnum.Education:
        return "Pendidikan";
      case EwithdrawalTypeEnum.Voluntary:
        return "Sukarela";
      case EwithdrawalTypeEnum.FiftyYear:
        return "Umur 50 Tahun";
      case EwithdrawalTypeEnum.Eos:
        return "Tamat Perkhidmatan";
      case EwithdrawalTypeEnum.Dormant:
        return "Tidak Aktif (Dormant)";
      case EwithdrawalTypeEnum.Program:
        return "Program Khas";
      // Add here for other types in your enum
      default:
        return "Jenis Pengeluaran Tidak Diketahui";
    }
  }

  setIntegrationLog(errorInfo: string | null | undefined) {
    if (!errorInfo) {
      this.integration = { success: true };
      return;
    }

    this.integration = {
      success: false,
      raw: errorInfo,
      ...this.parse(errorInfo),
    };
  }

  private parse(raw: string) {
    const lines = raw.split("\n");

    const firstLine = (lines[0] || "").trim();
    const category = firstLine.startsWith("LCMS_") ? firstLine : undefined;

    const getKV = (key: string) => {
      const line = lines.find((l) => l.startsWith(key + "="));
      return line ? line.substring((key + "=").length).trim() : undefined;
    };

    const responseBody = this.extractSection(raw, "responseBody=", "payload=");
    const payload = this.extractSection(raw, "payload=", undefined);

    return {
      category,
      time: getKV("time"),
      endpoint: getKV("endpoint"),
      status: getKV("status"),
      exception: getKV("exception"),
      message: getKV("message"),
      responseBody,
      payload,
    };
  }

  /** Extract multi-line section like responseBody= ... until nextKey */
  private extractSection(raw: string, startKey: string, nextKey?: string) {
    const start = raw.indexOf(startKey);
    if (start < 0) return undefined;

    const afterStart = raw.substring(start + startKey.length);
    if (!nextKey) return afterStart.trim();

    const next = afterStart.indexOf("\n" + nextKey);
    if (next < 0) return afterStart.trim();

    return afterStart.substring(0, next).trim();
  }

  copyText(text?: string | null) {
    if (!text) return;

    // modern browsers
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => {
          // optional feedback
          Swal.fire({
            icon: "success",
            title: "Copied",
            timer: 900,
            showConfirmButton: false,
          });
          console.log("Copied");
        })
        .catch(() => this.fallbackCopy(text));
      return;
    }

    // fallback
    this.fallbackCopy(text);
  }

  private fallbackCopy(text: string) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();

    try {
      document.execCommand("copy");
      Swal.fire({
        icon: "success",
        title: "Copied",
        timer: 900,
        showConfirmButton: false,
      });
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
