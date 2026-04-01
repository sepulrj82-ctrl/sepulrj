import { inject } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router,
  RouterStateSnapshot,
} from "@angular/router";
import { UserDto } from "../../@services/gen";
import RoleEnum = UserDto.RoleEnum;
import { AuthService } from "../../@services/auth-service";
import { LocalStorageService } from "../../@services/local-storage.service";
import {CurrentUserDto} from "../../@models/current-user.dto";

export const authGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
) => {
  const router = inject(Router);
  const authService = inject(AuthService);
  const ls = inject(LocalStorageService);

  const isLoggedIn = authService.isAuthenticated();
  if (!isLoggedIn) {
    authService.logout();
    return false
  }

  if (isLoggedIn) {
    const userDto: CurrentUserDto = authService.getCurrentUser();
    if (!userDto || !userDto.roles) {
      router.navigate(["/auth/login"]);
      return false;
    }

    const roles = Array.isArray(userDto.roles)
      ? userDto.roles
      : [userDto.roles];

    // ✅ Block logged-in users from accessing /auth/login
    if (state.url.includes("/auth/login")) {
      if (roles.includes(RoleEnum.RoleAdmin.toString())) {
        router.navigate(["/admin"]);
      } else if (roles.includes(RoleEnum.RoleContributor.toString())) {
        router.navigate(["/dashboard"]);
      } else if (roles.includes(RoleEnum.RoleMsd.toString())) {
        router.navigate(["/inquiry/inbox"]);
      } else {
        router.navigate(["/"]); // fallback
      }
      return false;
    }

    // Redirect if accessing root
    if (state.url === "/") {
      if (roles.includes(RoleEnum.RoleAdmin.toString())) {
        router.navigate(["/admin"]);
        return false;
      } else if (roles.includes(RoleEnum.RoleContributor.toString())) {
        router.navigate(["/dashboard"]);
        return false;
      } else if (roles.includes(RoleEnum.RoleMsd.toString())) {
        router.navigate(["/inquiry/inbox"]);
        return false;
      }
    }

    return true;
  }

  // Not logged in
  router.navigate(["/auth/login"], {
    queryParams: { returnUrl: state.url.split("?")[0] },
  });

  return false;
};
