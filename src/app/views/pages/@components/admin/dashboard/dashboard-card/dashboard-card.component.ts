import { Component, Input } from "@angular/core";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { ChartComponent } from "ng-apexcharts";
import { FeatherIconDirective } from "../../../../../../core/feather-icon/feather-icon.directive";
import {
  NgbDropdown,
  NgbDropdownItem,
  NgbDropdownMenu,
  NgbDropdownToggle,
  NgbInputDatepicker,
} from "@ng-bootstrap/ng-bootstrap";
import { CommonModule, DecimalPipe, NgClass, NgStyle } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  AdminDashboardControllerService,
  DashboardAdminDto,
  DashboardDto,
  UserControllerService,
} from "@services/gen";
import { LangService } from "@services/lang.service";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";

@Component({
  selector: "app-dashboard-card",
  standalone: true,
  imports: [
    CommonModule,
    CardComponent,
    CardHeaderComponent,
    CardContentComponent,
    CardFooterComponent,
    ChartComponent,
    FeatherIconDirective,
    NgbDropdown,
    NgbDropdownItem,
    NgbDropdownMenu,
    NgbDropdownToggle,
    DecimalPipe,
    FormsModule,
    NgbInputDatepicker,
    NgClass,
    NgStyle,
    TranslatePipe,
  ],
  templateUrl: "./dashboard-card.component.html",
  styleUrl: "./dashboard-card.component.scss",
})
export class DashboardCardComponent {
  @Input() title: string = "";
  @Input() value: DashboardAdminDto;
  @Input() type: string = "";

  @Input() mwp: number = 0;
  @Input() mwa: number = 0;
  @Input() kiosk: number = 0;
  @Input() android: number = 0;
  @Input() ios: number = 0;
  @Input() subtitle: string = "";
  @Input() isLoading: boolean = false;

  @Input() icon: string = "users";
  @Input() iconColor: string = "primary";
  selectedFilter: any;

  constructor(public langService: LangService) {}

  get iconBgColor(): string {
    const map: any = {
      primary: "rgba(13, 110, 253, 0.1)",
      success: "rgba(25, 135, 84, 0.1)",
      danger: "rgba(220, 53, 69, 0.1)",
      warning: "rgba(255, 193, 7, 0.15)",
      info: "rgba(13, 202, 240, 0.1)",
    };

    return map[this.iconColor] || map.primary;
  }

  onDateRangeChange(value: string) {
    if (value === "today") {
      this.selectedFilter = value;
    } else if (value === "month") {
      this.selectedFilter = value;
    } else {
      this.selectedFilter = value;
    }
  }

  get titleKey(): string {
    if (this.type === "ACTIVE") {
      switch (this.selectedFilter) {
        case "today":
          return "dashboard.active_today";
        case "month":
          return "dashboard.active_this_month";
        default:
          return "dashboard.active_last_3_months";
      }
    } else {
      switch (this.selectedFilter) {
        case "today":
          return "dashboard.register_today";
        case "month":
          return "dashboard.register_this_month";
        default:
          return "dashboard.register_last_3_months";
      }
    }
  }
}
