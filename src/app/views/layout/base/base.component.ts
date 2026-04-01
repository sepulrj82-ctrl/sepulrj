// src/app/views/layout/base/base.component.ts
import { Component, OnInit, inject } from "@angular/core";
import {
  RouteConfigLoadEnd,
  RouteConfigLoadStart,
  Router,
  RouterOutlet,
} from "@angular/router";

import { NavbarComponent } from "../navbar/navbar.component";
import { FooterComponent } from "../footer/footer.component";
import { StickyNavbarComponent } from "../sticky-navbar/sticky-navbar.component";
import { SidebarComponent } from "@views/layout/sidebar/sidebar.component";
import { AuthService } from "@services/auth-service";
import { CurrentUserDto } from "@models/current-user.dto";
import { UserDto } from "@services/gen";
import RoleEnum = UserDto.RoleEnum;
import { MENU } from "@views/layout/navbar/menu";
import { MenuItem } from "@views/layout/navbar/menu.model";
import { NgClass, NgStyle } from "@angular/common";

@Component({
  selector: "app-base",
  standalone: true,
  imports: [
    RouterOutlet,
    NavbarComponent,
    FooterComponent,
    StickyNavbarComponent,
    SidebarComponent,
    NgClass,
    NgStyle,
  ],
  templateUrl: "./base.component.html",
  styleUrl: "./base.component.scss",
})
export class BaseComponent implements OnInit {
  isLoading = false;
  isAdmin = false;
  isSidebarOpen = false; // mobile drawer state
  userDto: CurrentUserDto = {} as CurrentUserDto;
  userRole: any;
  menuItems: MenuItem[] = [];

  private router = inject(Router);

  constructor(private authService: AuthService) {}
  ngOnInit(): void {
    // Spinner for lazy loaded routes
    this.router.events.forEach((event) => {
      if (event instanceof RouteConfigLoadStart) {
        this.isLoading = true;
      } else if (event instanceof RouteConfigLoadEnd) {
        this.isLoading = false;
      }
    });

    this.userDto = this.authService.getCurrentUser();

    for (const role of this.userDto.roles) {
      this.userRole = role;
      console.log(`userrole`, this.userRole);
    }

    if (this.userRole === RoleEnum.RoleAdmin) {
      this.isAdmin = true;

      this.menuItems = MENU.filter((menuItem) =>
        this.hasAccess(menuItem, this.userDto?.roles),
      );
    }
  }

  hasAccess(menu: MenuItem, userRoles: string[]): boolean {
    // Check if the menu requires root user
    if (menu.requiresRootUser && this.userDto?.username !== "root") {
      return false; // Only root user can access this menu
    }

    // Check if the menu has specific role restrictions
    if (menu.roles && menu.roles.length > 0) {
      if (!menu.roles.some((role) => userRoles.includes(role))) {
        return false; // User has none of the required roles
      }
    }

    // Check and filter submenus if they exist
    if (menu.subMenus && menu.subMenus.length > 0) {
      menu.subMenus = menu.subMenus
        .map((subMenu) => ({
          ...subMenu,
          subMenuItems:
            subMenu.subMenuItems?.filter(
              (subMenuItem) =>
                !subMenuItem.roles ||
                subMenuItem.roles.some((role) => userRoles.includes(role)),
            ) || [],
        }))
        .filter((subMenu) => subMenu.subMenuItems.length > 0);

      return menu.subMenus.length > 0; // Keep menu if it has accessible submenus
    }

    return true; // Allow if no roles are specified
  }

  toggleSidebar() {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  closeSidebar() {
    this.isSidebarOpen = false;
  }
}
