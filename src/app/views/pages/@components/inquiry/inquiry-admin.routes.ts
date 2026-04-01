import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "admin/inquiry", pathMatch: "full" },
  {
    path: "",
    loadComponent: () =>
      import("./inquiry.component").then((c) => c.InquiryComponent),
    children: [
      {
        path: "inbox",
        loadComponent: () =>
          import("./inbox/inbox.component").then((c) => c.InboxComponent),
      },
      {
        path: "read",
        loadComponent: () =>
          import("./read/read.component").then((c) => c.ReadComponent),
      },
      {
        path: "compose",
        loadComponent: () =>
          import("./compose/compose.component").then((c) => c.ComposeComponent),
      },
    ],
  },
] as Routes;
