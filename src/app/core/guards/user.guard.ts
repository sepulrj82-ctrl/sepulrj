import { Injectable } from "@angular/core";
import {
  CanActivate,
  CanActivateChild,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
} from "@angular/router";
import { AuthService } from "../../@services/auth-service";
import { UserDto } from "../../@services/gen";
import RoleEnum = UserDto.RoleEnum;
import {CurrentUserDto} from "../../@models/current-user.dto";

@Injectable({
  providedIn: "root",
})
export class UserGuard implements CanActivate, CanActivateChild {
  constructor(
    private router: Router,
    private authService: AuthService,
  ) {}

  canActivate(
    next: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): boolean {
    return this.isUser();
  }

  canActivateChild(
    childRoute: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
  ): boolean {
    return this.isUser();
  }

  private isUser(): boolean {
    const userDto: CurrentUserDto = this.authService.getCurrentUser(); // Fetch user data from AuthService

    if (!userDto || !userDto.roles) {
      this.router.navigate(["login"]);
      return false;
    }

    const roles = Array.isArray(userDto.roles)
      ? userDto.roles
      : [userDto.roles];

    if (
      roles.includes(RoleEnum.RoleContributor.toString()) ||
      roles.includes(RoleEnum.RoleMsd.toString())
    ) {
      return true; // Allow access to admin routes
    }

    this.router.navigate(["admin"]);
    return false;
  }
}
