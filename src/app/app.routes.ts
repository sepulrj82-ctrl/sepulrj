import {Routes} from "@angular/router";
import {BaseComponent} from "./views/layout/base/base.component";
import {authGuard} from "./core/guards/auth.guard";
import {AdminGuard} from "./core/guards/admin.guard";
import {UserGuard} from "./core/guards/user.guard";
import {MaintenanceComponent} from "./views/pages/@components/maintenance/maintenance.component";
import {MaintenanceGuard} from "./core/guards/maintenance.guard";
import {MydidCallbackComponent} from "./views/pages/@components/auth/login-mydid/mydid-callback.component";
import {
  WithdrawalDeathMainComponent
} from "./views/pages/@components/withdrawal-death/withdrawal-death/withdrawal-death-main.component";
import {
  WithdrawalDeathSubmissionComponent
} from "./views/pages/@components/withdrawal-death/withdrawal-death-submission/withdrawal-death-submission.component";
import {
  WithdrawalDeathMenuComponent
} from "./views/pages/@components/withdrawal-death/withdrawal-death-menu/withdrawal-death-menu.component";
import {
  WithdrawalDeathSearchComponent
} from "./views/pages/@components/withdrawal-death/withdrawal-death-search/withdrawal-death-search.component";
import {UserGuideComponent} from "./views/pages/@shared/user-guide/user-guide.component";


// @ts-ignore
const routes: Routes = [
  { path: "maintenance", component: MaintenanceComponent },
  { path: "app-user-guide", component: UserGuideComponent },
  { path: "mydid-callback", component: MydidCallbackComponent },

  // New withdrawal routes
  { path: "withdrawal/menu", component: WithdrawalDeathMenuComponent },
  { path: "withdrawal/application/new", component: WithdrawalDeathMainComponent },
  { path: "withdrawal/application/check", component: WithdrawalDeathSearchComponent },

  // Redirects from old URLs to new ones
  { path: "withdrawal-submission-beneficiary-menu", redirectTo: "withdrawal/menu", pathMatch: "full" },
  { path: "withdrawal-beneficiary", redirectTo: "withdrawal/application/new", pathMatch: "full" },
  { path: "withdrawal-submission-beneficiary-search", redirectTo: "withdrawal/application/check", pathMatch: "full" },

  // Old route (deprecated, kept for reference)
  { path: "withdrawal-submission-beneficiary", component: WithdrawalDeathSubmissionComponent },
  {
    path: "auth",
    loadChildren: () => import("./views/pages/@components/auth/auth.routes"),
  },
  {
    path: "",
    component: BaseComponent,
    canActivate: [authGuard, MaintenanceGuard],
    canActivateChild: [authGuard],
    children: [
      {
        path: "user-profile",
        loadChildren: () =>
          import("./views/pages/@components/user-profile/profile.routes"),
      },
      {
        path: "admin/inquiry",
        loadChildren: () =>
          import("./views/pages/@components/inquiry/inquiry-admin.routes"),
      },
    ],
  },
  {
    path: "",
    component: BaseComponent,
    canActivate: [authGuard, MaintenanceGuard],
    canActivateChild: [authGuard, UserGuard],
    children: [
      { path: "", redirectTo: "dashboard", pathMatch: "full" },
      {
        path: "dashboard",
        loadChildren: () =>
          import("./views/pages/@components/dashboard/dashboard.routes"),
      },
      {
        path: "withdrawal2",
        loadChildren: () =>
          import("./views/pages/@components/withdrawal2/withdrawal2.routes"),
      },
      {
        path: "contribution",
        loadChildren: () =>
          import("./views/pages/@components/contribution/contribution.routes"),
      },
      {
        path: "unit-trust",
        loadChildren: () =>
          import("./views/pages/@components/unit-trust/unit-trust.routes"),
      },
      {
        path: "inquiry",
        loadChildren: () =>
          import("./views/pages/@components/inquiry/inquiry.routes"),
      },
      {
        path: "contact-us",
        loadChildren: () =>
          import("./views/pages/@components/contact-us/contact-us.routes"),
      },
      {
        path: "announcement",
        loadChildren: () =>
          import(
            "./views/pages/@components/announcement-user/announcement-user.routes"
          ),
      },
      {
        path: "faq",
        loadChildren: () => import("./views/pages/@components/faq/faq.routes"),
      },
      {
        path: "statement-report",
        loadChildren: () =>
          import("./views/pages/@components/report/report.routes"),
      },
      {
        path: "apps",
        loadChildren: () => import("./views/pages/apps/apps.routes"),
      },
      {
        path: "ui-components",
        loadChildren: () =>
          import("./views/pages/ui-components/ui-components.routes"),
      },
      {
        path: "advanced-ui",
        loadChildren: () =>
          import("./views/pages/advanced-ui/advanced-ui.routes"),
      },
      {
        path: "forms",
        loadChildren: () => import("./views/pages/forms/forms.routes"),
      },
      {
        path: "charts",
        loadChildren: () => import("./views/pages/charts/charts.routes"),
      },
      {
        path: "tables",
        loadChildren: () => import("./views/pages/tables/tables.routes"),
      },
      {
        path: "icons",
        loadChildren: () => import("./views/pages/icons/icons.routes"),
      },
      {
        path: "general",
        loadChildren: () => import("./views/pages/general/general.routes"),
      },
    ],
  },
  {
    path: "admin",
    component: BaseComponent,
    canActivate: [authGuard, MaintenanceGuard],
    canActivateChild: [authGuard, AdminGuard],
    children: [
      { path: "", redirectTo: "dashboard", pathMatch: "full" },
      {
        path: "users",
        canActivate: [authGuard],
        loadChildren: () =>
          import("./views/pages/@components/admin/users/users.routes"),
      },
      {
        path: "contributors",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/contributors/contributors.routes"
          ),
      },
      {
        path: "setting",
        loadChildren: () =>
          import("./views/pages/@components/admin/setting/setting.routes"),
      },
        {
            path: "contact-us",
            children: [
                {
                    path: "email",
                    loadChildren: () =>
                        import("./views/pages/@components/admin/contact-us/email/email-setting.routes"),
                },
                {
                    path: "location",
                    loadChildren: () =>
                        import("./views/pages/@components/admin/contact-us/location/location.routes"),
                },
                {
                    path: "social-link",
                    loadChildren: () =>
                        import("./views/pages/@components/admin/contact-us/social-link/social-link.routes"),
                },
                {
                    path: "whatsapp",
                    loadChildren: () =>
                        import("./views/pages/@components/admin/contact-us/whatsapp/whatsapp.routes"),
                },
            ]
        },
      {
        path: "announcement",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/announcement/announcement.routes"
          ),
      },
        {
            path: "organizer",
            loadChildren: () =>
                import("./views/pages/@components/admin/organizer/organizer.routes"),
        },
      {
        path: "faq",
        loadChildren: () =>
          import("./views/pages/@components/admin/faq/faq.routes"),
      },
      {
        path: "broadcast",
        loadChildren: () =>
          import("./views/pages/@components/admin/broadcast/broadcast.routes"),
      },
      {
        path: "benefit-program",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/benefit-program/benefit-program.routes"
          ),
      },
      {
        path: "benefit-category",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/benefit-category/benefit-category.routes"
          ),
      },
        {
            path: "benefit-vendor",
            loadChildren: () =>
                import (
                    "./views/pages/@components/admin/benefit-vendor/benefit-vendor.routes"
                    ).then(m => m.default)
        },
      {
        path: "chatbot-faq",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/chatbot-faq/chatbot-faq.routes"
          ),
      },
      {
        path: "banner-management",
        loadChildren: () =>
          import("./views/pages/@components/admin/banner-management/banner-management.routes"),
      },
      {
        path: "withdrawal",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/withdrawal/admin-withdrawal.routes"
          ),
      },
      {
        path: "contribution",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/contribution/admin-contribution.routes"
          ),
      },
      {
        path: "dashboard",
        loadChildren: () =>
          import("./views/pages/@components/admin/dashboard/dashboard.routes"),
      },
      {
        path: "super-admin",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/super-admin/super-admin.routes"
          ),
      },
      {
        path: "user-activities",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/user-activities/user-activities.routes"
          ),
      },
      {
        path: "sms-logs",
        loadChildren: () =>
          import("./views/pages/@components/admin/sms-logs/sms-logs.routes"),
      },
      {
        path: 'consent-tracking-log',
        loadChildren: () =>
            import("./views/pages/@components/admin/consent-tracking-log/consent-tracking-log.routes"),
      },
      {
        path: "email-logs",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/email-logs/email-logs.routes"
          ),
      },
      {
        path: "profile-completion",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/profile-completion/profile-completion.routes"
          ),
      },
      {
        path: "eappointment",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/eappointment/eappointment.routes"
          ),
      },
      {
        path: "einvitation",
        loadChildren: () =>
          import(
            "./views/pages/@components/admin/einvitation/einvitation.routes"
          ),
      },
    ],
  },
  {
    path: "error",
    loadComponent: () =>
      import("./views/pages/error/error.component").then(
        (c) => c.ErrorComponent,
      ),
  },
  {
    path: "error/:type",
    loadComponent: () =>
      import("./views/pages/error/error.component").then(
        (c) => c.ErrorComponent,
      ),
  },
  { path: "**", redirectTo: "error/404", pathMatch: "full" },
];
export default routes
