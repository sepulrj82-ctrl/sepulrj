import { Injectable } from "@angular/core";
import { LocalStorageService } from "./local-storage.service";
import { take } from "rxjs/operators";
import { TourService, IStepOption } from "ngx-ui-tour-ng-bootstrap";

type TourSection =
  | "login"
  | "loginPassword"
  | "registration"
  | "dashboard"
  | "menu";

@Injectable({ providedIn: "root" })
export class TourManagerService {
  constructor(
    private tourService: TourService<IStepOption>,
    private ls: LocalStorageService,
  ) {}

  startSectionTour(section: TourSection, force: boolean = false) {
    const key = `${section}TourShown`;
    if (!force && this.ls.getItem(key)) return;

    const steps = this.getStepsForSection(section);
    if (steps.length === 0) return;

    this.tourService.initialize(steps);
    this.tourService.start();

    this.tourService.end$.pipe(take(1)).subscribe(() => {
      this.ls.setItem(key, "true");
    });
  }

  restartSectionTour(section: TourSection) {
    const steps = this.getStepsForSection(section);
    if (steps.length === 0) return;

    this.tourService.initialize(steps);
    this.tourService.start();
  }

  isTourRunning(): boolean {
    if (this.tourService.getStatus() == 1) {
      return true;
    }
    return false;
  }

  private getStepsForSection(section: TourSection): IStepOption[] {
    const allSteps: Record<TourSection, IStepOption[]> = {
      login: [
        {
          anchorId: "login.welcome",
          content:
            "Selamat datang ke MyWIRA. Sila ikuti panduan untuk log masuk.",
          title: "Selamat Datang",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "login.changeLanguage",
          content: "Anda boleh menukar bahasa di sini.",
          title: "Tukar Bahasa",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "login.username",
          content: "Masukkan Nombor Tentera atau Nombor Kad Pengenalan anda.",
          title: "ID Pengguna",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "login.registerNewAccount",
          content: "Klik di sini jika anda belum mempunyai akaun.",
          title: "Daftar Akaun Baharu",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "login.forgotPassword",
          content: "Lupa kata laluan? Klik di sini untuk menetapkan semula.",
          title: "Lupa Kata Laluan",
          placement: "top",
          enableBackdrop: true,
        },
      ],
      loginPassword: [
        {
          anchorId: "loginPassword.secureWord",
          content:
            "Perkataan keselamatan akan dipaparkan di sini sebagai langkah keselamatan tambahan.",
          title: "Perkataan Keselamatan",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "loginPassword.secureWordTick",
          content: "Sahkan perkataan keselamatan dengan menanda semak di sini.",
          title: "Sahkan Perkataan",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "loginPassword.password",
          content: "Masukkan kata laluan anda untuk meneruskan.",
          title: "Kata Laluan",
          placement: "top",
          enableBackdrop: true,
        },
        {
          anchorId: "loginPassword.passwordButton",
          content: "Klik butang ini untuk log masuk ke MyWIRA.",
          title: "Butang Log Masuk",
          placement: "top",
          enableBackdrop: true,
        },
      ],
      registration: [
        {
          anchorId: "registration.form",
          content:
            "Lengkapkan semua maklumat yang diperlukan untuk mendaftar akaun baharu.",
          title: "Pendaftaran",
          placement: "auto",
          enableBackdrop: true,
          route: "registration",
        },
      ],
      dashboard: [
        {
          anchorId: "dashboard.totalContribution",
          content:
            "Jumlah permohonan terkini anda dipaparkan di sini untuk rujukan mudah.",
          title: "Jumlah Permohonan",
          placement: "auto",
          enableBackdrop: true,
          route: "dashboard",
        },
        {
          anchorId: "dashboard.totalDividen",
          content:
            "Lihat jumlah dividen terkumpul yang anda telah terima setakat ini.",
          title: "Jumlah Dividen",
          placement: "auto",
          enableBackdrop: true,
          route: "dashboard",
        },
        {
          anchorId: "dashboard.totalSubmission",
          content:
            "Pantau bilangan penyerahan atau permohonan yang telah anda buat.",
          title: "Jumlah Penyerahan",
          placement: "auto",
          enableBackdrop: true,
          route: "dashboard",
        },
      ],
      menu: [
        {
          anchorId: "menu.changeAccount",
          content: "Tekan menu ini untuk menukar akaun anda.",
          title: "Tukar Akaun",
          placement: "auto",
          enableBackdrop: true,
          route: "dashboard",
        },
        {
          anchorId: "menu.subMenuProfile",
          content: "Gunakan menu ini untuk mengakses profil anda.",
          title: "Profil",
          placement: "auto",
          enableBackdrop: true,
          route: "dashboard",
        },
      ],
    };

    return allSteps[section] || [];
  }
}
