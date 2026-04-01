import {Component, Input} from "@angular/core";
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
import {DecimalPipe, NgClass, NgStyle} from "@angular/common";
import {FormsModule} from "@angular/forms";

@Component({
  selector: "app-dashboard-basic",
  standalone: true,
  imports: [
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
  ],
  templateUrl: "./dashboard-basic.component.html",
  styleUrl: "./dashboard-basic.component.scss",
})
export class DashboardBasicComponent {
  @Input() title: string = "";
  @Input() value: any = 0;
  @Input() subtitle: string = "";
  @Input() isLoading: boolean = false;
  @Input() icon: string = 'users';
  @Input() iconColor: string = 'primary';

  get iconBgColor(): string {
    const map: any = {
      primary: 'rgba(13, 110, 253, 0.1)',
      success: 'rgba(25, 135, 84, 0.1)',
      danger: 'rgba(220, 53, 69, 0.1)',
      warning: 'rgba(255, 193, 7, 0.15)',
      info: 'rgba(13, 202, 240, 0.1)',
    };

    return map[this.iconColor] || map.primary;
  }

}