import { Injectable } from "@angular/core";
import {User, UserControllerService, UserDto} from "./gen";
import { LocalStorageService } from "./local-storage.service";
import { Router } from "@angular/router";
import { CurrentUserDto } from "@models/current-user.dto";
import {Observable} from "rxjs";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  private readonly LOGIN_TYPE_KEY = "loginType";

  constructor(
    private ls: LocalStorageService,
    private us:UserControllerService,
    private router: Router
  ) {}

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    return !this.isTokenExpired(token);
  }

  isTokenExpired(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      const currentTime = Math.floor(Date.now() / 1000);
      return payload.exp < currentTime;
    } catch (error) {
      return true;
    }
  }

  public logout(): void {
    const typeLogin = this.getLoginType();
    this.ls.clear();
    setTimeout(() => {
      if (typeLogin == "kiosk") {
        this.router.navigate(["/auth/kiosk-login"]);
      } else {
        this.router.navigate(["/auth/login"]);
      }
    }, 50);
  }

  public getUser(): UserDto {
    let currentUser = this.getCurrentUser();

    if (!currentUser.roles || currentUser.roles.length == 0) {
      return null;
    }

    const role = currentUser.roles[0];

    return  {
      id: currentUser.id,
      uuid: currentUser.uuid,
      role: role,
      roles: [role],
      username: currentUser.username,
      userProfile: {
        fullName: currentUser.fullName
      },
    } as UserDto ;
  }

  public getCurrentUser(): CurrentUserDto {
    const token = this.getToken();
    if (!token) {
      return {} as CurrentUserDto;
    }
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return {
        id: payload.id,
        uuid: payload.uuid,
        username: payload.username,
        fullName: payload.fullName,
        roles: payload.roles || [],
        lastLoginDate: payload.lastLoginDate
          ? new Date(payload.lastLoginDate)
          : null,
      } as CurrentUserDto;
    } catch (error) {
      console.error("Error parsing token:", error);
      return {} as CurrentUserDto; // Return empty object on error
    }
  }

    public getFullUser$(): Observable<UserDto> {
        let uuid = this.getCurrentUser().uuid;
        return this.us.getUserByUuidGet(uuid)
    }

  public setToken(token: string): void {
    this.ls.setItem("token", token);
  }

  public getToken(): string | null {
    return this.ls.getItem("token");
  }

  public setLoginType(type: "portal" | "kiosk") {
    this.ls.setItem(this.LOGIN_TYPE_KEY, type);
  }

  public getLoginType(): "portal" | "kiosk" | null {
    const type = this.ls.getItem(this.LOGIN_TYPE_KEY);
    return (type as "portal" | "kiosk") ?? "portal";
  }
}
