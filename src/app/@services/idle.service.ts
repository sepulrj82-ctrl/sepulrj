import { Injectable } from "@angular/core";
import { DEFAULT_INTERRUPTSOURCES, Idle } from "@ng-idle/core";
import { Keepalive } from "@ng-idle/keepalive";
import { Router } from "@angular/router";
import { SweetAlertService } from "./sweet-alert.service";
import Swal from "sweetalert2";
import { AppConfigControllerService } from "./gen";
import { LocalStorageService } from "./local-storage.service";

@Injectable({
  providedIn: "root",
})
export class IdleService {
  sessionTimout = 600; // Second

  constructor(
    private idle: Idle,
    private keepalive: Keepalive,
    private router: Router,
    private sweetAlertService: SweetAlertService,
    private appConfigControllerService: AppConfigControllerService,
    private ls: LocalStorageService,
  ) {
    this.getConfig();
  }

  getConfig() {
    this.appConfigControllerService
      .getAppConfigByKeyGet("password.session")
      .subscribe(
        (res) => {
          if (res) {
            this.sessionTimout = +res.value;
            // this.setupIdleWatch();
          }
        },
        (error) => {
          this.sessionTimout = 600;
          // this.setupIdleWatch();
        },
      );
  }

  setupIdleWatch(): void {
    this.idle.setIdle(this.sessionTimout); //in second
    this.idle.setTimeout(30); // 30-second timeout countdown
    this.idle.setInterrupts(DEFAULT_INTERRUPTSOURCES);

    this.idle.onIdleEnd.subscribe(() => {
      console.log("User is active again.");
    });

    this.idle.onTimeoutWarning.subscribe((countdown: number) => {
      console.log(`You will time out in ${countdown} seconds!`);

      if (countdown === 30) {
        // Show SweetAlert modal
        this.sweetAlertService.confirmSessionAction().then((result) => {
          if (result.isConfirmed) {
            this.resetTimer(); // User wants to stay signed in
          } else if (
            result.isDismissed ||
            result.dismiss === Swal.DismissReason.cancel ||
            result.dismiss === Swal.DismissReason.timer
          ) {
            this.logout(); // User clicked cancel or didn't respond
          }
        });
      }
    });

    this.idle.onTimeout.subscribe(() => {
      console.log("Session timed out!");
      this.logout();
    });

    this.idle.watch();
  }

  resetTimer(): void {
    this.idle.watch();
    console.log("Session extended.");
  }

  logout(): void {
    this.stopIdle();
    this.ls.clear();
    this.router.navigate(["/auth/login"]);
  }

  stopIdle() {
    this.idle.stop();
  }

  startIdle() {
    this.idle.watch(); // Restart idle detection
  }
}
