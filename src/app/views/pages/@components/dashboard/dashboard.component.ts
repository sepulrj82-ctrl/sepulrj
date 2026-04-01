import {Component, inject, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {NgbAlertModule, NgbDatepickerModule, NgbDropdownModule, NgbModal,} from "@ng-bootstrap/ng-bootstrap";
import {NgApexchartsModule} from "ng-apexcharts";
import {ThemeCssVariableService, ThemeCssVariablesType,} from "@core/services/theme-css-variable.service";
import {AuthService} from "@services/auth-service";
import {DatePipe, DecimalPipe, NgClass, NgForOf, NgIf, UpperCasePipe,} from "@angular/common";
import {LocalStorageService} from "@services/local-storage.service";
import {TranslatePipe, TranslateService} from "@ngx-translate/core";
import {
  Contribution,
  ContributionControllerService,
  ContributorAccountDto,
  ContributorControllerService,
  DashboardControllerService,
  DashboardDto,
  KeyValueDto,
  SyncDividendResDto,
  SyncPreEligibilityDto,
  UserControllerService,
  UserDto,
  WithdrawalHistory,
} from "@services/gen";
import {Router} from "@angular/router";
import {PreEligibilityComponent} from "@views/pages/@components/dashboard/pre-eligibility/pre-eligibility.component";
import {SpinnerComponent} from "../../@shared/spinner/spinner.component";
import {TourAnchorNgBootstrapDirective} from "ngx-ui-tour-ng-bootstrap";
import {TourManagerService} from "@services/tour-manager.service";
import {AnnouncementService} from "@services/announcement.service";
import {LangService} from "@services/lang.service";
import {forkJoin} from "rxjs";
import {ContributorService} from "@services/contributor.service";
import {SweetAlertService} from "@services/sweet-alert.service";
import {ProfileCompletionService} from "@services/profile-completion.service";
import {
  ProfileCompletionModalComponent
} from "../../@shared/profile-completion-modal/profile-completion-modal.component";
import {CustomDatePipe} from "@views/pages/@shared/custom-date-pipe/custom-date.pipe";
import ContributionTypeEnum = Contribution.ContributionTypeEnum;
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import { UserConsentModalComponent } from "@views/pages/@shared/user-consent-modal/user-consent-modal.component";

@Component({
  selector: "app-dashboard",
  standalone: true,
  imports: [
    NgbDropdownModule,
    FormsModule,
    NgbDatepickerModule,
    NgApexchartsModule,
    TranslatePipe,
    DecimalPipe,
    NgForOf,
    NgIf,
    PreEligibilityComponent,
    NgbAlertModule,
    SpinnerComponent,
    TourAnchorNgBootstrapDirective,
    NgClass,
    UpperCasePipe,
    DatePipe,
    CustomDatePipe,
  ],
  templateUrl: "./dashboard.component.html",
  styleUrl: "./dashboard.component.scss",
  providers: [DatePipe, DecimalPipe],
})
export class DashboardComponent implements OnInit {
  isLoading: boolean = false;
  user: any;
  userDto: UserDto;
  data: DashboardDto;
  inServices: SyncPreEligibilityDto[] = [];
  contributorAccount: ContributorAccountDto;
  keys1: KeyValueDto[] | null;
  keys2: KeyValueDto[] | null;
  keys3: KeyValueDto[] | null;
  totalAmountChart1: number = 0;
  totalAmountChart2: number = 0;
  totalAmountChart3: number = 0;
  accountNo: string = null;
  accounts: ContributorAccountDto[] = [];
  currentAccount: ContributorAccountDto | null = null;
  contributionList: any = [];
  // Apex Chart
  chart1: ApexCharts | any = {};
  chart2: ApexCharts | any = {};
  chart3: ApexCharts | any = {};
  themeCssVariables = inject(ThemeCssVariableService).getThemeCssVariables();
  translation: any;
  message = "";
  lastLoginDate: string;
  currDate: Date = new Date();
  latestMonth: string;
  openingYear: string;
  years: number[] = [];
  selectedYear: number = new Date().getFullYear();
  filteredDividendData: SyncDividendResDto[] = [];
  isLoadingCharts = false;
  rank: string;
  accountType: string;
  isShowAmount = false;
  chartCount = 2;
  formatStar: string = "*****";

  profile = {
    photoUrl: "assets/images/army-profile.jpg",
    fullName: "Captain Ahmad Zul",
    rank: "Captain",
    serviceNo: "A1234567",
    unit: "Royal Malay Regiment",
    contact: {
      email: "ahmad.zul@army.gov.my",
      phone: "+6012-3456789",
    },
  };

  avatarError = false;

  getInitials(fullName: string): string {
    return fullName
      .split(" ")
      .map((n) => n.charAt(0))
      .join("")
      .toUpperCase();
  }

  constructor(
    private r: Router,
    private dtp: DatePipe,
    private tl: TranslateService,
    private sa: SweetAlertService,
    private ms: NgbModal,
    private ls: LocalStorageService,
    private aus: AuthService,
    private dp: DecimalPipe,
    private router: Router,
    private ds: DashboardControllerService,
    private tm: TourManagerService,
    private cc: ContributorControllerService,
    private ucs: UserControllerService,
    private as: AnnouncementService,
    public langService: LangService,
    private ccs: ContributorService,
    private ccc: ContributionControllerService,
    private pcs: ProfileCompletionService,
  ) {}

  ngOnInit() {
    this.tm.startSectionTour("dashboard");

    this.getUserProfile();
    this.getDateInfo();
    this.checkUserConsent();

    this.accountNo = this.ls.getItem("accountNo");

    if (this.ccs.getContributorAccountFromLS()) {
      this.currentAccount = this.ccs.getContributorAccountFromLS();
      this.accountType = this.ccs.getContributorAccountFromLS().accountType
    }

    if (this.accountNo && this.currentAccount && this.accountType) {
      this.chartCount = 2;
      if (this.currentAccount.accountType === "COMPULSORY") {
        this.chartCount = 3;
      }
      this.getYearList();
      this.onDividendYearChange(this.selectedYear);
      this.getAccountList();
      this.getDashboardData(this.accountNo);
    } else {
      this.initDashboard();
    }

    this.getContribution();

  }

  initDashboard() {
    this.accountType = 'VOLUNTARY';
    this.data = {
      totalContribution: 0.0,
      totalDividen: 0.0,
      totalPendingSubmission: 0.0,
      totalWithdrawal: 0.0,
    } as DashboardDto;
  }

  get chartColClass() {
    return this.chartCount === 2 ? "col-lg-6" : "col-lg-4";
  }

  getDateInfo() {
    this.user = this.aus.getUser();
    // get last login date
    const inputDate = this.user?.lastLoginDate
      ? new Date(this.user?.lastLoginDate)
      : new Date();
    this.lastLoginDate = this.dtp.transform(inputDate, "MM/dd/Y h:mm a");
    // get opening date
    this.openingYear = this.dtp.transform(new Date(2025, 0, 1), "dd MMM yyyy");
    // get previous month
    this.latestMonth = this.dtp.transform(
      new Date(this.currDate.getFullYear(), this.currDate.getMonth(), 0),
      "dd MMM yyyy",
    );
  }

  getAccountList() {
    this.cc
      .getPagedContributorAccountGet("", this.userDto.uuid)
      .subscribe((result) => {
        this.accounts = result
          .sort((a, b) => {
            const suffixA = parseInt(a.accountNo.split("-")[1], 10);
            const suffixB = parseInt(b.accountNo.split("-")[1], 10);
            return suffixB - suffixA; // descending
          })
          .slice(0, 3); // get latest 3
      });
  }

  getDashboardData(accountNo: string): void {
    this.cc.getContributorAccountGet(null, accountNo).subscribe(
      (res) => {
        this.contributorAccount = res;
        this.getDashboardCharts(res.accountUuid);
        this.getInServices(res.accountUuid);
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  getDashboardCharts(accountUuid: string): void {
    this.isLoadingCharts = true;
    forkJoin([
      this.ds.getDashboardChartGet(accountUuid, 0),
      this.ds.getDashboardChartGet(accountUuid, 1),
      this.ds.getDashboardChartGet(accountUuid, 2),
    ]).subscribe({
      next: ([res1, res2, res3]) => {
        this.keys1 = res1.data ? res1.data : null;
        this.totalAmountChart1 =
          this.keys1?.reduce((acc, cur) => acc + +cur.value, 0) || 0;
        this.keys2 = res2.data ? res2.data : null;
        this.totalAmountChart2 =
          this.keys2?.reduce((acc, cur) => acc + +cur.value, 0) || 0;
        this.keys3 = res3.data ? res3.data : null;
        this.totalAmountChart3 =
          this.keys3?.reduce((acc, cur) => acc + +cur.value, 0) || 0;
        this.translateChartLabel();
        this.isLoadingCharts = false;
      },
      error: (err) => {
        console.error("Error loading dashboard charts", err);
        this.isLoadingCharts = false;
      },
    });

    this.ds
      .getDashboardByAccountUuidGet(this.contributorAccount.accountUuid)
      .subscribe(
        (res) => {
          this.data = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        },
      );
  }

  getUserProfile() {
    this.userDto = this.aus.getUser();

    this.ucs.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;
        this.rank = res.userProfile.srankCodeDescription
          ? res.userProfile.srankCodeDescription
          : "";
      },
      (error) => {},
    );
  }

  getYearList() {
    const currentYear = new Date().getFullYear();
    const historyYear = new Date().getFullYear() - 7;
    for (let y = currentYear; y > historyYear; y--) {
      this.years.push(y);
    }
  }

  translateChartLabel() {
    // Translate label
    this.tl.stream("init.token").subscribe((res: string) => {
      this.translation = this.tl.instant([
        "dashboard.chart1.lblTotal",
        "dashboard.chart1.lblDonut1",
        "dashboard.chart1.lblDonut2",
        "dashboard.chart1.lblDonut3",
        "dashboard.chart1.lblDonut4",
        "dashboard.chart2.lblTotal",
        "dashboard.chart2.lblDonut1",
        "dashboard.chart2.lblDonut2",
        "dashboard.chart3.lblTotal",
        "dashboard.chart3.lblDonut1",
        "dashboard.chart3.lblDonut2",
        "common.noItem",
      ]);

      // Render this chart after translate
      this.chart1 = this.getChart1Options(this.themeCssVariables);
      this.chart2 = this.getChart2Options(this.themeCssVariables);
      this.chart3 = this.getChart3Options(this.themeCssVariables);
    });
  }

  getInServices(accountUuid: string) {
    this.cc.syncInServicePreEligibilityGet(accountUuid).subscribe(
      (res1) => {
        this.cc.syncHybridServicePreEligibilityGet(accountUuid).subscribe(
          (res2) => {
            let res = [
              ...res1.filter(
                (x) => x.allowed && x.withdrawalType !== "PROGRAM",
              ),
              ...res2.filter(
                (x) => x.allowed && x.withdrawalType !== "PROGRAM",
              ),
            ];
            this.inServices = res;
            this.isLoading = false;
          },
          (error) => {
            this.isLoading = false;
          },
        );
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  getChart1Options(themeVariables: ThemeCssVariablesType) {
    let formatTotal = this.dp.transform(this.totalAmountChart1, "1.2-2");
    let formatLang = this.translation["common.noItem"];
    if (this.totalAmountChart1) {
      if (this.isShowAmount === false) {
        formatTotal = this.formatStar;
      }
    }

    return {
      series: this.keys1.map((item) => item.value),
      chart: {
        type: "donut",
        height: "300px",
      },
      labels: [
        this.translation["dashboard.chart1.lblDonut1"],
        this.translation["dashboard.chart1.lblDonut2"],
        this.translation["dashboard.chart1.lblDonut3"],
        this.translation["dashboard.chart1.lblDonut4"],
      ],
      plotOptions: {
        pie: {
          donut: {
            size: "67%", // Inner hollow space
            labels: {
              show: true,
              value: {
                show: true,
                fontSize: "16px",
                fontWeight: 1000,
                formatter: function (val) {
                  return (
                    "RM" +
                    Number(val).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  );
                },
              },
              total: {
                show: true,
                label:
                  formatTotal !== "0.00"
                    ? this.translation["dashboard.chart1.lblTotal"]
                    : "",
                fontSize: "14px",
                fontWeight: 600,
                color: themeVariables.primary,
                formatter: function () {
                  return formatTotal !== "0.00"
                    ? "RM " + formatTotal
                    : formatLang;
                },
              },
            },
          },
        },
      },
      responsive: [
        {
          breakpoint: 1000,
          options: {
            chart: {
              width: 300,
            },
          },
        },
      ],
      dataLabels: {
        enabled: false,
        formatter: function (val) {
          // Format the value as a string with commas and two decimal places
          return (
            val.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }) + "%"
          );
        },
      },
      tooltip: {
        enabled: true,
        fillSeriesColor: false,
        theme: false,
        y: {
          formatter: function (val) {
            // Format the tooltip value with commas and two decimal places
            return (
              "RM" +
              Number(val).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            );
          },
        },
      },
      colors: ["#2e378e", "#ED1F24", "#27AAE1", "#ED1F24"],
      fill: {
        type: ["solid", "pattern", "solid", "solid"], // Apply pattern only to index 1 & 3
        pattern: {
          enabled: true,
          style: ["", "horizontalLines", "", ""], // Will be applied only to 'pattern' types
          width: 6,
          height: 6,
          strokeWidth: 9,
          strokeColor: "#FFFFFF", // White stripes
        },
        opacity: 1,
      },
    };
  }

  getChart2Options(themeVariables: ThemeCssVariablesType) {
    let formatTotalAcc2 = this.dp.transform(this.totalAmountChart2, "1.2-2");
    let formatLang = this.translation["common.noItem"];

    if (this.totalAmountChart2) {
      if (this.isShowAmount === false) {
        formatTotalAcc2 = this.formatStar;
      }
    }

    return {
      series: this.keys2.map((item) => item.value),
      chart: {
        type: "donut",
        height: "300px",
      },
      labels: [
        this.translation["dashboard.chart2.lblDonut1"],
        this.translation["dashboard.chart2.lblDonut2"],
      ],
      colors: ["#2e378e", "#27AAE1"],
      plotOptions: {
        pie: {
          donut: {
            size: "67%", // Inner hollow space
            labels: {
              show: true,
              value: {
                show: true,
                fontSize: "16px",
                fontWeight: 1000,
                formatter: function (val) {
                  return (
                    "RM" +
                    Number(val).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  );
                },
              },

              total: {
                show: true,
                label:
                  formatTotalAcc2 !== "0.00"
                    ? this.translation["dashboard.chart2.lblTotal"]
                    : "",
                fontSize: "14px",
                fontWeight: 600,
                color: themeVariables.primary,
                formatter: function () {
                  return formatTotalAcc2 !== "0.00"
                    ? "RM " + formatTotalAcc2
                    : formatLang;
                },
              },
            },
          },
        },
      },
      responsive: [
        {
          breakpoint: 1000,
          options: {
            chart: {
              width: 100,
            },
            legend: {
              show: false, // Ensure legend is hidden in all responsive views
            },
          },
        },
      ],
      dataLabels: {
        enabled: true,
        formatter: function (val) {
          if (+val.toLocaleString() <= 40) {
            return "40%";
          } else {
            return "60%";
          }
        },
      },
      tooltip: {
        enabled: true,
        fillSeriesColor: false,
        theme: false,
        y: {
          formatter: function (val) {
            // Format the tooltip value with commas and two decimal places
            return (
              "RM " +
              Number(val).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            );
          },
        },
      },
    };
  }

  getChart3Options(themeVariables: ThemeCssVariablesType) {
    let formatTotalAcc3 = this.dp.transform(this.totalAmountChart3, "1.2-2");
    let formatLang = this.translation["common.noItem"];

    if (this.totalAmountChart3) {
      if (this.isShowAmount === false) {
        formatTotalAcc3 = this.formatStar;
      }
    }

    return {
      series: this.keys3.map((item) => item.value),
      chart: {
        height: "300px",
        type: "donut",
      },
      labels: [
        this.translation["dashboard.chart3.lblDonut1"],
        this.translation["dashboard.chart3.lblDonut2"],
      ],
      colors: ["#2e378e", "#22aae1"],
      plotOptions: {
        pie: {
          expandOnClick: false,
          donut: {
            size: "67%", // Inner hollow space
            labels: {
              show: true,
              value: {
                show: true,
                fontSize: "16px",
                fontWeight: 1000,
                formatter: function (val) {
                  // Format the value as a string with commas and two decimal places
                  return (
                    "RM" +
                    Number(val).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  );
                },
              },
              total: {
                show: true,
                label:
                  formatTotalAcc3 !== "0.00"
                    ? this.translation["dashboard.chart3.lblTotal"]
                    : "",
                fontSize: "14px",
                fontWeight: 600,
                color: themeVariables.primary,
                formatter: function () {
                  return formatTotalAcc3 !== "0.00"
                    ? "RM " + formatTotalAcc3
                    : formatLang;
                },
              },
            },
          },
        },
      },
      responsive: [
        {
          breakpoint: 480,
          options: {
            chart: {
              height: 250,
            },
          },
          legend: {
            show: false, // Ensure legend is hidden in all responsive views
          },
        },
      ],
      dataLabels: {
        enabled: false,
        formatter: function (val) {
          // Format the value as a string with commas and two decimal places
          return (
            val.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }) + "%"
          );
        },
      },
      tooltip: {
        enabled: true,
        fillSeriesColor: false,
        theme: false,
        y: {
          formatter: function (val) {
            // Format the tooltip value with commas and two decimal places
            return (
              "RM" +
              Number(val).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
            );
          },
        },
      },
      fill: {
        opacity: 1,
      },
      stroke: {
        show: true,
        width: 1,
      },
    };
  }

  viewWithdrawal(item) {
    this.r.navigateByUrl("/withdrawal2?type=" + item.withdrawalType);
  }

  onDividendYearChange(year: number | string) {
    const currentYear = parseInt(year.toString(), 10);
    const lastYear = currentYear - 1;
    this.selectedYear = currentYear;

    // Clear current data & show spinner if needed
    this.filteredDividendData = [];

    // Get account ID
    const accountUuid = this.ccs
      .getContributorAccountFromLS()
      .accountUuid.toString();

    // Make both API calls in parallel
    forkJoin([
      this.cc.syncDividendGet(accountUuid, currentYear.toString()),
      this.cc.syncDividendGet(accountUuid, lastYear.toString()),
    ]).subscribe(
      ([selectedData, previousData]) => {
        // Adjust depending on your API response structure
        const results = [];
        if (selectedData) results.push(selectedData);
        if (previousData) results.push(previousData);

        // Sort by year descending, just in case
        this.filteredDividendData = results.sort((a, b) => b.year - a.year);
        console.log(results);
      },
      (err) => {
        // Handle error (optional)
        this.filteredDividendData = [];
      },
    );
  }

  switchAccount(account: ContributorAccountDto): void {
    if (this.currentAccount.accountNo != account.accountNo) {
      this.currentAccount = account;
      this.ls.setItem("accountNo", this.currentAccount.accountNo);
      this.ccs.setContributorAccountToLS(account);
      window.location.reload();
      this.getDashboardData(this.currentAccount.accountNo);
    }
  }

  getDisplayStatus(status): string {
    const withdrawalStatus = status;
    if (withdrawalStatus) {
      if (withdrawalStatus === "PAID") {
        return "dashboard.status.paid";
      } else if (withdrawalStatus === "APPROVED") {
        return "dashboard.status.success";
      } else if (withdrawalStatus === "SUCCESS") {
        return "dashboard.status.success";
      } else if (withdrawalStatus === "SUBMITTED") {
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

  getBadgeClass(status) {
    const withdrawalStatus = status;
    if (withdrawalStatus) {
      if (withdrawalStatus === "PAID") {
        return "bg-primary";
      } else if (withdrawalStatus === "APPROVED") {
        return "color-account-5";
      } else if (withdrawalStatus === "SUCCESS") {
        return "color-account-5";
      } else if (withdrawalStatus === "SUBMITTED") {
        return "color-account-5";
      } else if (withdrawalStatus === "REJECTED") {
        return "color-account-4";
      } else {
        return "bg-warning text-white";
      }
    } else {
      return "bg-warning text-white";
    }
  }

  getLatestHistory(
    histories?: WithdrawalHistory[],
  ): WithdrawalHistory | undefined {
    return histories && histories.length
      ? histories.reduce((latest, current) =>
          new Date(current.creationTime) > new Date(latest.creationTime)
            ? current
            : latest,
        )
      : undefined;
  }

  getContribution() {
    if (this.ccs.getContributorAccountFromLS()) {
      this.ccc.getContributionByTypeGet(
          this.ccs.getContributorAccountFromLS().id,
          this.accountType === "COMPULSORY"
              ? ContributionTypeEnum.Tca
              : ContributionTypeEnum.Voluntary)
          .subscribe((res) => {
            this.contributionList = res;
          });
    } else {
      this.userDto = this.aus.getUser();
      this.ucs.getUserByUuidGet(this.userDto.uuid).subscribe(
          (res) => {
            this.userDto = res;
            this.ccc.getContributionByMilitaryNoGet(
                this.userDto.userProfile.militaryNo,
                ContributionTypeEnum.Voluntary)
                .subscribe((res) => {
                  this.contributionList = res;

                  if (!this.accountNo && this.contributionList.length === 0) {
                    this.sa.promptFirstTimeContributor().then((res) => {
                      if (res.isConfirmed) {
                        this.router.navigateByUrl("contribution/menu");
                      }
                    });
                  }
                  else if(!this.accountNo && this.contributionList.length > 0){
                    this.sa.promptProceedToLogout().then((res) => {
                      if (res.isConfirmed) {
                        this.router.navigateByUrl("auth/login");
                      }
                    });
                  }
                });
          },
          (error) => {},
      );
    }
  }

  viewContribution() {
    const contributionType = this.contributionList[0].contributionType;
    this.r.navigateByUrl("contribution?type=" + contributionType);
  }

  viewUserProfile() {
    this.r.navigateByUrl("user-profile/profile/profile-edit");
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

  getDisplayContributionStatus(item: any) {
    switch (item.contributionStatus) {
      case "DRAFTED":
        return "contribution.listing.status.draft";
      case "REJECTED":
        return "contribution.listing.status.fail";
      case "SUCCESS":
        return "contribution.listing.status.success";
      case undefined:
      case null:
      case "":
        return "contribution.listing.status.pending";
      default:
        return "contribution.listing.status.pending";
    }
  }

  getContributionBadgeClass(item: any): string {
    switch (item.contributionStatus) {
      case "SUCCESS":
        return "mw-color-success";
      case "REJECTED":
        return "mw-color-danger";
      case "DRAFTED":
        return "mw-color-info";
      case undefined:
      case null:
      case "":
        return "bg-warning text-white";
      default:
        return "bg-warning text-white";
    }
  }

  toggleTotalVisibility() {
    this.isShowAmount = !this.isShowAmount;

    // Render this chart after translate
    this.chart1 = this.getChart1Options(this.themeCssVariables);
    this.chart2 = this.getChart2Options(this.themeCssVariables);
    this.chart3 = this.getChart3Options(this.themeCssVariables);
  }

  checkUserConsent() {
    this.aus.getFullUser$().subscribe((userDto) => {
      if (userDto && userDto?.userProfile?.consentDate) {
        this.checkProfileCompletion();
      } else {
        this.openUserConsentModal(userDto);
      }
    });
  }

  checkProfileCompletion(): void {
    this.aus.getFullUser$().subscribe(userDto => {
      if (userDto && userDto?.userProfile?.militaryNo) {
        this.pcs
          .isProfileIncomplete(userDto?.userProfile?.militaryNo)
          .subscribe((isIncomplete) => {
            if (isIncomplete) {
              this.openProfileCompletionModal(userDto);
            } else {
              setTimeout(() => {
                this.as.getAnnouncement();
              }, 2000);
            }
          });
      }
    })
  }

  openProfileCompletionModal(userDto: UserDto): void {
    const modalRef = this.ms.open(ProfileCompletionModalComponent, {
      size: "lg",
      backdrop: "static",
      keyboard: false,

    });

    modalRef.componentInstance.militaryNo = userDto.userProfile?.militaryNo;

    modalRef.componentInstance.onClose.subscribe(() => {
      modalRef.close();

      setTimeout(() => {
        this.as.getAnnouncement();
      }, 2000);
    });
  }

  openUserConsentModal(userDto: UserDto): void {
    const modalRef = this.ms.open(UserConsentModalComponent, {
      size: "lg",
      centered: true,
      backdrop: "static",
      keyboard: false,
    });

    modalRef.componentInstance.userUuid = userDto.uuid;

    modalRef.componentInstance.onClose.subscribe(() => {
      this.checkProfileCompletion();
      modalRef.close();
    });
  }
}
