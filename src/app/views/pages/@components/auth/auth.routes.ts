import { Routes } from "@angular/router";
import { authGuard } from "../../../../core/guards/auth.guard";

export default [
  { path: "", redirectTo: "login", pathMatch: "full" },
  {
    path: "login",
    loadComponent: () =>
      import("./login/login.component").then((c) => c.LoginComponent),
  },
  {
    path: "admin-login",
    loadComponent: () =>
      import("./admin-login/admin-login.component").then(
        (c) => c.AdminLoginComponent,
      ),
  },
  {
    path: "kiosk-login",
    loadComponent: () =>
      import("./kiosk-login/kiosk-login.component").then((c) => c.KioskLoginComponent,),
  },
  {
    path: "register",
    loadComponent: () =>
      import("./register/register.component").then((c) => c.RegisterComponent),
  },
  {
    path: "forgot-password",
    loadComponent: () =>
      import("./forgot-password/forgot-password.component").then(
        (c) => c.ForgotPasswordComponent,
      ),
  },
  {
    path: "reset-password",
    loadComponent: () =>
      import("./reset-password/reset-password.component").then(
        (c) => c.ResetPasswordComponent,
      ),
  },
  {
    path: "admin-register-validate-account",
    loadComponent: () =>
      import(
        "./first-time-register-account/first-time-register-account.component"
      ).then((c) => c.FirstTimeRegisterAccountComponent),
  },
] as Routes;
