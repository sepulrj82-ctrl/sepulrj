import {
  Component,
  EventEmitter,
  HostListener,
  OnInit,
  Output,
  TemplateRef,
} from "@angular/core";
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
} from "@angular/router";
import { NgbDropdownModule, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { ThemeModeService } from "../../../core/services/theme-mode.service";
import { NgClass, NgIf } from "@angular/common";
import { MENU } from "./menu";
import { MenuItem } from "./menu.model";
import { FeatherIconDirective } from "../../../core/feather-icon/feather-icon.directive";
import {
  ContributorAccountDto,
  ContributorControllerService,
  UserDto,
} from "../../../@services/gen";
import { AuthService } from "../../../@services/auth-service";
import { LangService } from "../../../@services/lang.service";
import { LocalStorageService } from "../../../@services/local-storage.service";
import { TranslatePipe, TranslateService } from "@ngx-translate/core";
import { FormsModule } from "@angular/forms";
import { IdleService } from "../../../@services/idle.service";
import { ContributorService } from "../../../@services/contributor.service";
import { TourAnchorNgBootstrapDirective } from "ngx-ui-tour-ng-bootstrap";
import { TourManagerService } from "../../../@services/tour-manager.service";
import RoleEnum = UserDto.RoleEnum;
import { CurrentUserDto } from "../../../@models/current-user.dto";
import { environment } from "../../../../environments/environment";

@Component({
  selector: "app-navbar",
  standalone: true,
  imports: [
    NgbDropdownModule,
    FeatherIconDirective,
    RouterLink,
    RouterLinkActive,
    NgIf,
    NgClass,
    TranslatePipe,
    FormsModule,
    TourAnchorNgBootstrapDirective,
  ],
  templateUrl: "./navbar.component.html",
  styleUrl: "./navbar.component.scss",
})
export class NavbarComponent implements OnInit {
  currentTheme: string;
  menuItems: MenuItem[] = [];
  currentlyOpenedNavItem: HTMLElement | undefined;
  accountSwitchModalCloseRes: string = "";
  userDto: CurrentUserDto = {} as CurrentUserDto;
  userInitials: string = "";
  result: string;
  contributorAccounts: ContributorAccountDto[] = [];
  selectedAccountNo: any = null;
  selectedAccount: ContributorAccountDto = {} as ContributorAccountDto;
  userRole: any;
  typeLogin: any;
  isProd: boolean = environment.production;
  isAdmin: boolean = false;
  isDesktop: boolean = window.matchMedia("(min-width: 992px)").matches;
  @Output() menuToggle = new EventEmitter<void>();

  constructor(
    private router: Router,
    private authService: AuthService,
    private themeModeService: ThemeModeService,
    protected langService: LangService,
    private ls: LocalStorageService,
    private tl: TranslateService,
    private modalService: NgbModal,
    private cs: ContributorControllerService,
    private ccs: ContributorService,
    private idleService: IdleService,
    private tourManager: TourManagerService,
  ) {
    this.tourManager.startSectionTour("menu");

    if (ls.getItem("accountNo")) {
      this.selectedAccountNo = ls.getItem("accountNo");
      this.selectedAccount.accountNo = this.ls.getItem("accountNo");
    }

    if (ccs.getContributorAccountFromLS()) {
      this.selectedAccount = ccs.getContributorAccountFromLS();
    }

    this.typeLogin = this.authService.getLoginType();
  }

  ngOnInit(): void {
    this.themeModeService.currentTheme.subscribe((theme) => {
      this.currentTheme = theme;
      this.showActiveTheme(this.currentTheme);
    });

    this.userDto = this.authService.getCurrentUser();
    if (this.userDto?.fullName) {
      this.userInitials = this.getInitials(this.userDto.fullName);
    }

    for (const role of this.userDto.roles) {
      this.userRole = role;
      console.log(`userrole`, this.userRole);
    }

    if (this.userRole === RoleEnum.RoleContributor) {
      this.getContributorAccount();
    } else if (this.userRole === RoleEnum.RoleAdmin) {
      this.isAdmin = true;
    }

    this.menuItems = MENU.filter((menuItem) =>
      this.hasAccess(menuItem, this.userDto?.roles),
    );

    /**
     * Close the header menu after a route change on tablet and mobile devices
     */
    // if (window.matchMedia('(max-width: 991px)').matches) {
    this.router.events.forEach((event) => {
      if (event instanceof NavigationEnd) {
        document
          .querySelector(".horizontal-menu .bottom-navbar")
          ?.classList.remove("header-toggled");

        document
          .querySelector('[data-toggle="horizontal-menu-toggle"]')
          ?.classList.remove("open");

        document.body.classList.remove("header-open");
      }
    });
    // }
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

  showActiveTheme(theme: string) {
    const themeSwitcher = document.querySelector(
      "#theme-switcher",
    ) as HTMLInputElement;
    const box = document.querySelector(".box") as HTMLElement;

    if (!themeSwitcher) {
      return;
    }

    // Toggle the custom checkbox based on the theme
    if (theme === "dark") {
      themeSwitcher.checked = true;
      box.classList.remove("light");
      box.classList.add("dark");
    } else if (theme === "light") {
      themeSwitcher.checked = false;
      box.classList.remove("dark");
      box.classList.add("light");
    }
  }

  /**
   * Change the theme on #theme-switcher checkbox changes
   */
  onThemeCheckboxChange(e: Event) {
    const checkbox = e.target as HTMLInputElement;
    const newTheme: string = checkbox.checked ? "dark" : "light";
    this.themeModeService.toggleTheme(newTheme);
    this.showActiveTheme(newTheme);
  }

  /**
   * Logout
   */
  onLogout(e: Event) {
    e.preventDefault();
    this.idleService.stopIdle();
    this.ls.clear();
    setTimeout(() => {
      if (this.typeLogin === "kiosk") {
        this.router.navigate(["/auth/kiosk-login"]);
      } else {
        this.router.navigate(["/auth/login"]);
      }
    }, 50);
  }

  /**
   * Fixed header menu on scroll
   */
  @HostListener("window:scroll", ["$event"]) getScrollHeight() {
    if (!this.isAdmin && window.matchMedia("(min-width: 992px)").matches) {
      let header: HTMLElement = document.querySelector(
        ".horizontal-menu",
      ) as HTMLElement;
      if (window.pageYOffset >= 60) {
        // header.parentElement!.classList.add("fixed-on-scroll");
      } else {
        // header.parentElement!.classList.remove("fixed-on-scroll");
      }
    }
  }

  /**
   * Returns true or false depending on whether the given menu item has a child
   * @param item menuItem
   */
  hasItems(item: MenuItem) {
    return item.subMenus !== undefined ? item.subMenus.length > 0 : false;
  }

  /**
   * Toggle the header menu on tablet and mobile devices
   */
  toggleHeaderMenu() {
    // document.querySelector('.horizontal-menu .bottom-navbar')!.classList.toggle('header-toggled');

    const horizontalMenuToggleButton = document.querySelector(
      '[data-toggle="horizontal-menu-toggle"]',
    );
    const bottomNavbar = document.querySelector(
      ".horizontal-menu .bottom-navbar",
    );
    if (!bottomNavbar?.classList.contains("header-toggled")) {
      bottomNavbar?.classList.add("header-toggled");
      horizontalMenuToggleButton?.classList.add("open");
      document.body.classList.add("header-open"); // Used to create a backdrop"
    } else {
      bottomNavbar?.classList.remove("header-toggled");
      horizontalMenuToggleButton?.classList.remove("open");
      document.body.classList.remove("header-open");
    }
  }

  // Show or hide the submenu on mobile and tablet devices when a nav-item is clicked
  toggleSubmenuOnSmallDevices(navItem: HTMLElement) {
    if (window.matchMedia("(max-width: 991px)").matches) {
      if (this.currentlyOpenedNavItem === navItem) {
        this.currentlyOpenedNavItem = undefined;
      } else {
        this.currentlyOpenedNavItem = navItem;
      }
    }
  }

  getInitials(name: string): string {
    const titles = [
      "dr",
      "mr",
      "ms",
      "mrs",
      "prof",
      "dato",
      "datuk",
      "tun",
      "tuan",
      "puan",
    ];

    const nameParts = name
      .replace(/\(([^)]+)\)/g, "") // Remove anything in brackets like (DR)
      .trim()
      .split(/\s+/)
      .map((part) => part.replace(/[^a-zA-Z]/g, "")) // Remove punctuation
      .filter(
        (part) => !titles.includes(part.toLowerCase()) && part.length > 0,
      );

    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    } else if (nameParts.length === 1) {
      return nameParts[0][0].toUpperCase();
    }

    return ""; // No usable name parts
  }

  onHomePage() {
    const roles = Array.isArray(this.userDto?.roles)
      ? this.userDto.roles
      : [this.userDto.roles];

    if (roles.includes(RoleEnum.RoleAdmin.toString())) {
      this.router.navigateByUrl("/admin");
    } else {
      this.router.navigateByUrl("/dashboard");
    }
  }

  onChangeAccount(content: TemplateRef<any>) {
    this.getContributorAccount();
    this.modalService
      .open(content, {})
      .result.then((result) => {
        this.accountSwitchModalCloseRes = "Modal closed" + result;
      })
      .catch((res) => {});
  }

  getContributorAccount() {
    this.cs
      .getPagedContributorAccountGet(this.userDto.uuid, "")
      .subscribe((result) => {
        // Sort by numeric suffix of accountNo in descending order
        const sortedAccounts = result.sort((a, b) => {
          const suffixA = parseInt(a.accountNo.split("-")[1], 10);
          const suffixB = parseInt(b.accountNo.split("-")[1], 10);
          return suffixB - suffixA;
        });

        // Take only the top 3 accounts
        this.contributorAccounts = sortedAccounts.slice(0, 3);

        // Check if selectedAccountNo exists in the top 3
        const selectedInTop3 = this.contributorAccounts.find(
          (account) => account.accountNo === this.selectedAccountNo,
        );

        if (selectedInTop3) {
          // Selected account is in the top 3
          this.selectedAccount = selectedInTop3;
          this.ls.setItem("accountNo", this.selectedAccount.accountNo);
        } else {
          // Fallback to first in list
          this.selectedAccount = this.contributorAccounts[0];
          this.selectedAccountNo = this.selectedAccount.accountNo;
          this.ls.setItem("accountNo", this.selectedAccountNo);
        }
      });
  }

  confirmSwitch(modal: any) {
    if (
      this.selectedAccountNo &&
      this.ls.getItem("accountNo") !== this.selectedAccountNo
    ) {
      this.ls.setItem("accountNo", this.selectedAccountNo);
      this.selectedAccount = this.contributorAccounts.find(
        (account) => account.accountNo === this.selectedAccountNo,
      )!;
      this.ccs.setContributorAccountToLS(this.selectedAccount);
      console.log("Selected account:", this.selectedAccount);

      this.router
        .navigateByUrl("/dashboard")
        .then(() => window.location.reload());
    } else {
      console.log("No change in account");
    }
    modal.close("by: confirm");
  }

  onExternalClick(event: MouseEvent, url: string): void {
    event.preventDefault();
    event.stopPropagation(); // Keeps menu open if needed
    window.open(url, "_blank", "noopener,noreferrer");
  }

  protected readonly UserDto = UserDto;

  onMenuClick() {
    this.menuToggle.emit();
  }
}
