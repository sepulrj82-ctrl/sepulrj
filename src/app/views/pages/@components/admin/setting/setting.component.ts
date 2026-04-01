import { NgClass } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from "@angular/router";
import { NgbCollapseModule } from "@ng-bootstrap/ng-bootstrap";
import { AuthService } from "../../../../../@services/auth-service";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
  selector: "app-setting",
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NgbCollapseModule,
    NgClass,
    TranslatePipe,
  ],
  templateUrl: "./setting.component.html",
  styleUrl: "./setting.component.scss",
})
export class SettingComponent implements OnInit {
  public isAsideNavCollapsed = true;
  userDto: any;
  userInitials: string = "";

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.userDto = this.authService.getUser();
    if (this.userDto?.fullName) {
      this.userInitials = this.getInitials(this.userDto.fullName);
    }
  }

  getInitials(name: string): string {
    const nameParts = name.trim().split(/\s+/); // Split by spaces (handles multiple spaces)
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase(); // First and second name initials
    }
    return nameParts[0][0].toUpperCase(); // If only one name exists
  }

  isNomineeActive(): boolean {
    const url = this.router.url;
    return (
      url.includes("/user-profile/profile/nominee/list") ||
      url.includes("/user-profile/profile/nominee/view") ||
      url.includes("/user-profile/profile/nominee/create") ||
      url.includes("/user-profile/profile/nominee/edit")
    );
  }
}
