import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "", pathMatch: "full" },
  {
    path: "",
    children: [
      {
        path: "",
        loadComponent: () =>
          import("./withdrawal-main/withdrawal-main.component").then(
            (c) => c.WithdrawalMainComponent,
          ),
      },
      {
        path: "start",
        loadComponent: () =>
          import("./withdrawal-start/withdrawal-start.component").then(
            (c) => c.WithdrawalStartComponent,
          ),
      },
      {
        path: "submission",
        loadComponent: () =>
          import(
            "./withdrawal-submission/withdrawal-submission.component"
          ).then((c) => c.WithdrawalSubmissionComponent),
      },
      {
        path: "history",
        loadComponent: () =>
          import("./withdrawal-history/withdrawal-history.component").then(
            (c) => c.WithdrawalHistoryComponent,
          ),
      },
      {
        path: "menu",
        loadComponent: () =>
          import("./withdrawal-menu/withdrawal-menu.component").then(
            (c) => c.WithdrawalMenuComponent,
          ),
      },
    ],
  },
] as Routes;
