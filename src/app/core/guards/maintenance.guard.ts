import { Injectable } from "@angular/core";
import { CanActivate, Router } from "@angular/router";

@Injectable({
  providedIn: "root",
})
export class MaintenanceGuard implements CanActivate {
  isUnderMaintenance = false; // toggle this

  constructor(private router: Router) {}

  canActivate(): boolean {
    if (this.isUnderMaintenance) {
      this.router.navigate(["/maintenance"]);
      return false;
    }
    return true;
  }
}
