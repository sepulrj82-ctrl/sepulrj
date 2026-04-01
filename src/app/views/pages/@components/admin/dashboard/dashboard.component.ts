import { Component, inject, Input, OnInit } from "@angular/core";
import { DashboardCardComponent } from "./dashboard-card/dashboard-card.component";
import {
  AdminDashboardControllerService,
  DashboardAdminDto,
  UserControllerService,
  UserDto,
} from "../../../../../@services/gen";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import {
  ThemeCssVariableService,
  ThemeCssVariablesType,
} from "../../../../../core/services/theme-css-variable.service";
import { LangService } from "../../../../../@services/lang.service";
import { CardComponent } from "../../../@shared/card/card/card.component";
import { ChartComponent } from "ng-apexcharts";
import { CardContentComponent } from "../../../@shared/card/card-content/card-content.component";
import { NgClass, TitleCasePipe, UpperCasePipe } from "@angular/common";
import { AuthService } from "@services/auth-service";
import {
  NgbDropdown,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
  NgbInputDatepicker,
} from "@ng-bootstrap/ng-bootstrap";
import { FeatherIconDirective } from "@core/feather-icon/feather-icon.directive";
import { FormsModule } from "@angular/forms";
import { DashboardBasicComponent } from "@views/pages/@components/admin/dashboard/dashboard-basic/dashboard-basic.component";
import { DecimalPipe } from "@angular/common";

@Component({
  selector: "app-dashboard",
  standalone: true,
  imports: [
    DashboardCardComponent,
    TranslatePipe,
    CardComponent,
    CardContentComponent,
    ChartComponent,
    UpperCasePipe,
    FeatherIconDirective,
    FormsModule,
    NgbDropdown,
    NgbDropdownItem,
    NgbDropdownMenu,
    NgbDropdownToggle,
    NgbInputDatepicker,
    NgClass,
    TitleCasePipe,
    DashboardBasicComponent,
  ],
  templateUrl: "./dashboard.component.html",
  styleUrl: "./dashboard.component.scss",
})
export class DashboardComponent implements OnInit {
  @Input() selectedFilter: any;
  themeCssVariables = inject(ThemeCssVariableService).getThemeCssVariables();
  dashboardData: DashboardAdminDto;
  chartWithdrawal: ApexCharts | any = {};
  chartContribution: ApexCharts | any = {};
  isLoading = false;
  translation: any;
  userDto: UserDto;
  //Dto
  lastLoginDate: string;
  user: any;

  constructor(
    private ads: AdminDashboardControllerService,
    public langService: LangService,
    private ucs: UserControllerService,
    private tl: TranslateService,
    private aus: AuthService,
  ) {}

  ngOnInit() {
    this.userDto = this.aus.getUser();
    this.user = this.aus.getUser();
    this.getDashboardData();
  }

  translateChartLabel() {
    // Translate label
    this.tl.stream("init.token").subscribe((res: string) => {
      this.translation = this.tl.instant([
        "dashboard.total_withdrawal",
        "dashboard.total_contribution",
      ]);

      // Render this chart after translate
      this.chartWithdrawal = this.getChartWithdrawalOptions(
        this.themeCssVariables,
      );
      this.chartContribution = this.getChartContributionOptions(
        this.themeCssVariables,
      );
    });
  }

  getDashboardData() {
    this.isLoading = true;
    this.ads
      .getDashboardAdminGet("body", false, {
        httpHeaderAccept: "application/json" as any,
      })
      .subscribe((data) => {
        this.dashboardData = data;
        this.isLoading = false;
        this.translateChartLabel();
      });
  }

  getChartWithdrawalOptions(themeVariables: ThemeCssVariablesType) {
    return {
      title: {
        text: this.translation["dashboard.total_withdrawal"].toUpperCase(),
        align: "left",
        floating: false,
      },
      series: [
        {
          name: "MWP",
          data: [
            this.dashboardData.totalWithdrawalHajj
              ? this.dashboardData.totalWithdrawalHajj.mwp
              : 0,
            this.dashboardData.totalWithdrawalEducation
              ? this.dashboardData.totalWithdrawalEducation.mwp
              : 0,
            this.dashboardData.totalWithdrawalHousing
              ? this.dashboardData.totalWithdrawalHousing.mwp
              : 0,
            this.dashboardData.totalWithdrawalProgram
              ? this.dashboardData.totalWithdrawalProgram.mwp
              : 0,
            this.dashboardData.totalWithdrawalVoluntary
              ? this.dashboardData.totalWithdrawalVoluntary.mwp
              : 0,
            this.dashboardData.totalWithdrawalFiftyYear
              ? this.dashboardData.totalWithdrawalFiftyYear.mwp
              : 0,
            this.dashboardData.totalWithdrawalEos
              ? this.dashboardData.totalWithdrawalEos.mwp
              : 0,
            this.dashboardData.totalWithdrawalDormant
              ? this.dashboardData.totalWithdrawalDormant.mwp
              : 0,
            this.dashboardData.totalWithdrawalDisability
              ? this.dashboardData.totalWithdrawalDisability.mwp
              : 0,
            this.dashboardData.totalWithdrawalDeath
              ? this.dashboardData.totalWithdrawalDeath.mwp
              : 0,
          ],
        },
        {
          name: "MWA",
          data: [
            this.dashboardData.totalWithdrawalHajj
              ? this.dashboardData.totalWithdrawalHajj.mwa
              : 0,
            this.dashboardData.totalWithdrawalEducation
              ? this.dashboardData.totalWithdrawalEducation.mwa
              : 0,
            this.dashboardData.totalWithdrawalHousing
              ? this.dashboardData.totalWithdrawalHousing.mwa
              : 0,
            this.dashboardData.totalWithdrawalProgram
              ? this.dashboardData.totalWithdrawalProgram.mwa
              : 0,
            this.dashboardData.totalWithdrawalVoluntary
              ? this.dashboardData.totalWithdrawalVoluntary.mwa
              : 0,
            this.dashboardData.totalWithdrawalFiftyYear
              ? this.dashboardData.totalWithdrawalFiftyYear.mwa
              : 0,
            this.dashboardData.totalWithdrawalEos
              ? this.dashboardData.totalWithdrawalEos.mwa
              : 0,
            this.dashboardData.totalWithdrawalDormant
              ? this.dashboardData.totalWithdrawalDormant.mwa
              : 0,
            this.dashboardData.totalWithdrawalDisability
              ? this.dashboardData.totalWithdrawalDisability.mwa
              : 0,
            this.dashboardData.totalWithdrawalDeath
              ? this.dashboardData.totalWithdrawalDeath.mwa
              : 0,
          ],
        },
        {
          name: "IOS",
          data: [
            this.dashboardData.totalWithdrawalHajj
              ? this.dashboardData.totalWithdrawalHajj.ios
              : 0,
            this.dashboardData.totalWithdrawalEducation
              ? this.dashboardData.totalWithdrawalEducation.ios
              : 0,
            this.dashboardData.totalWithdrawalHousing
              ? this.dashboardData.totalWithdrawalHousing.ios
              : 0,
            this.dashboardData.totalWithdrawalProgram
              ? this.dashboardData.totalWithdrawalProgram.ios
              : 0,
            this.dashboardData.totalWithdrawalVoluntary
              ? this.dashboardData.totalWithdrawalVoluntary.ios
              : 0,
            this.dashboardData.totalWithdrawalFiftyYear
              ? this.dashboardData.totalWithdrawalFiftyYear.ios
              : 0,
            this.dashboardData.totalWithdrawalEos
              ? this.dashboardData.totalWithdrawalEos.ios
              : 0,
            this.dashboardData.totalWithdrawalDormant
              ? this.dashboardData.totalWithdrawalDormant.ios
              : 0,
            this.dashboardData.totalWithdrawalDisability
              ? this.dashboardData.totalWithdrawalDisability.ios
              : 0,
            this.dashboardData.totalWithdrawalDeath
              ? this.dashboardData.totalWithdrawalDeath.ios
              : 0,
          ],
        },
        {
          name: "ANDROID",
          data: [
            this.dashboardData.totalWithdrawalHajj
              ? this.dashboardData.totalWithdrawalHajj.android
              : 0,
            this.dashboardData.totalWithdrawalEducation
              ? this.dashboardData.totalWithdrawalEducation.android
              : 0,
            this.dashboardData.totalWithdrawalHousing
              ? this.dashboardData.totalWithdrawalHousing.android
              : 0,
            this.dashboardData.totalWithdrawalProgram
              ? this.dashboardData.totalWithdrawalProgram.android
              : 0,
            this.dashboardData.totalWithdrawalVoluntary
              ? this.dashboardData.totalWithdrawalVoluntary.android
              : 0,
            this.dashboardData.totalWithdrawalFiftyYear
              ? this.dashboardData.totalWithdrawalFiftyYear.android
              : 0,
            this.dashboardData.totalWithdrawalEos
              ? this.dashboardData.totalWithdrawalEos.android
              : 0,
            this.dashboardData.totalWithdrawalDormant
              ? this.dashboardData.totalWithdrawalDormant.android
              : 0,
            this.dashboardData.totalWithdrawalDisability
              ? this.dashboardData.totalWithdrawalDisability.android
              : 0,
            this.dashboardData.totalWithdrawalDeath
              ? this.dashboardData.totalWithdrawalDeath.android
              : 0,
          ],
        },
        {
          name: "KIOSK",
          data: [
            this.dashboardData.totalWithdrawalHajj
              ? this.dashboardData.totalWithdrawalHajj.kiosk
              : 0,
            this.dashboardData.totalWithdrawalEducation
              ? this.dashboardData.totalWithdrawalEducation.kiosk
              : 0,
            this.dashboardData.totalWithdrawalHousing
              ? this.dashboardData.totalWithdrawalHousing.kiosk
              : 0,
            this.dashboardData.totalWithdrawalProgram
              ? this.dashboardData.totalWithdrawalProgram.kiosk
              : 0,
            this.dashboardData.totalWithdrawalVoluntary
              ? this.dashboardData.totalWithdrawalVoluntary.kiosk
              : 0,
            this.dashboardData.totalWithdrawalFiftyYear
              ? this.dashboardData.totalWithdrawalFiftyYear.kiosk
              : 0,
            this.dashboardData.totalWithdrawalEos
              ? this.dashboardData.totalWithdrawalEos.kiosk
              : 0,
            this.dashboardData.totalWithdrawalDormant
              ? this.dashboardData.totalWithdrawalDormant.kiosk
              : 0,
            this.dashboardData.totalWithdrawalDisability
              ? this.dashboardData.totalWithdrawalDisability.kiosk
              : 0,
            this.dashboardData.totalWithdrawalDeath
              ? this.dashboardData.totalWithdrawalDeath.kiosk
              : 0,
          ],
        },
      ],
      chart: {
        type: "bar",
        height: 350,
        stacked: true,
      },
      colors: ["#2E378E", "#ED1F24", "#87d238", "#2b77bc", "#27AAE1"],
      legend: {
        show: true,
        position: "top",
        horizontalAlign: "center",
        showForSingleSeries: true,
      },
      fill: { opacity: 1 },
      plotOptions: {
        bar: {
          borderRadius: 6,
          borderRadiusApplication: "end",
          horizontal: true,
        },
      },
      yaxis: {
        title: {
          text: undefined,
        },
        labels: {
          show: true,
          style: {
            fontSize: "14px",
          },
        },
      },
      xaxis: {
        categories: [
          "Hajj",
          "Education",
          "Housing",
          "Program",
          "Voluntary",
          "Fifty Year",
          "EOS",
          "Dormant",
          "Disability",
          "Death",
        ],
        labels: {
          show: true,
          style: {
            fontSize: "14px",
          },
        },
      },
      responsive: [
        {
          breakpoint: 1000,
          options: {
            chart: { width: 300 },
          },
        },
      ],
    };
  }

  getChartContributionOptions(themeVariables: ThemeCssVariablesType) {
    return {
      title: {
        text: this.translation["dashboard.total_contribution"]?.toUpperCase(),
        align: "left",
        floating: false,
      },
      series: [
        {
          name: "MWP",
          data: [
            this.dashboardData.totalContributionTca.mwp,
            this.dashboardData.totalContributionVc.mwp,
          ],
        },
        {
          name: "MWA",
          data: [
            this.dashboardData.totalContributionTca.mwa,
            this.dashboardData.totalContributionVc.mwa,
          ],
        },
        {
          name: "IOS",
          data: [
            this.dashboardData.totalContributionTca.ios,
            this.dashboardData.totalContributionVc.ios,
          ],
        },
        {
          name: "ANDROID",
          data: [
            this.dashboardData.totalContributionTca.android,
            this.dashboardData.totalContributionVc.android,
          ],
        },
        {
          name: "KIOSK",
          data: [
            this.dashboardData.totalContributionTca.kiosk,
            this.dashboardData.totalContributionVc.kiosk,
          ],
        },
      ],
      chart: {
        type: "bar",
        height: 350,
        stacked: true,
      },
      colors: ["#2E378E", "#ED1F24", "#87d238", "#2b77bc", "#27AAE1"],
      fill: { opacity: 1 },
      plotOptions: {
        bar: {
          borderRadius: 6,
          borderRadiusApplication: "end",
          horizontal: true,
          barHeight: "35%",
        },
      },
      xaxis: {
        categories: ["TCA", "VC"],
        labels: {
          show: true,
          style: {
            fontSize: "12px",
          },
        },
      },
      legend: {
        show: true,
        position: "top",
        horizontalAlign: "center",
        showForSingleSeries: true,
      },
    };
  }
}
